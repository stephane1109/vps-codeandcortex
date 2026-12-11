from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import os
import re
import signal
import shutil
import subprocess
import sys
import time
import zipfile
import unicodedata
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_APP_DATA_ROOT = Path(os.environ.get("TMPDIR", "/tmp")) / "iramuteq-lite-data"
ANALYSIS_LOCK_FILENAME = "active-analysis.json"
ANALYSIS_LOCK_STALE_SECONDS = 300
ANALYSIS_HEARTBEAT_FILENAME = "heartbeat.json"
ANALYSIS_HEARTBEAT_MAX_AGE_SECONDS = 15
ANALYSIS_REMOTE_START_GRACE_SECONDS = 30
TERMINAL_JOB_STATES = {"cancelled", "completed", "done", "error", "failed", "success", "succeeded"}
JSON_READ_ATTEMPTS = 4
JSON_READ_RETRY_SECONDS = 0.05
APP_INSTANCE_ID = os.environ.get("HOSTNAME", "").strip() or f"local-{os.getpid()}"
TEXT_EXTENSIONS = {
    ".csv",
    ".html",
    ".htm",
    ".json",
    ".md",
    ".svg",
    ".txt",
    ".xml",
}
JOB_ID_PATTERN = re.compile(r"[A-Za-z0-9_-]+")


def env_truthy(name: str) -> bool:
    return str(os.environ.get(name, "")).strip().lower() in {"1", "true", "yes", "on"}


def ensure_directory(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def app_data_root() -> Path:
    configured = os.environ.get("IRAMUTEQ_APP_DATA_DIR", "").strip()
    base_path = Path(configured).expanduser() if configured else DEFAULT_APP_DATA_ROOT
    return ensure_directory(base_path.resolve())


def frontend_root() -> Path:
    return PROJECT_ROOT / "frontend"


def jobs_root() -> Path:
    return ensure_directory(app_data_root() / "jobs")


def job_root_for_id(job_id: str) -> Path:
    normalized_job_id = str(job_id or "").strip()
    if not normalized_job_id or not JOB_ID_PATTERN.fullmatch(normalized_job_id):
        raise ValueError("Identifiant de job invalide.")

    root = jobs_root().resolve()
    candidate = (root / normalized_job_id).resolve()
    try:
        candidate.relative_to(root)
    except ValueError as error:  # pragma: no cover - protected by the pattern above
        raise PermissionError("Le job demandé est en dehors du répertoire autorisé.") from error
    return candidate


def analysis_heartbeat_path(job_id: str) -> Path:
    return job_root_for_id(job_id) / ANALYSIS_HEARTBEAT_FILENAME


def analysis_heartbeat_is_fresh(job_id: str) -> bool:
    heartbeat_path = analysis_heartbeat_path(job_id)
    payload = try_read_json_file(heartbeat_path) if heartbeat_path.exists() else None
    try:
        updated_at = float((payload or {}).get("updated_at") or heartbeat_path.stat().st_mtime)
    except (OSError, TypeError, ValueError):
        return False
    return time.time() - updated_at <= ANALYSIS_HEARTBEAT_MAX_AGE_SECONDS


def clear_analysis_heartbeat(job_id: str | None) -> None:
    normalized_job_id = str(job_id or "").strip()
    if not normalized_job_id:
        return
    try:
        analysis_heartbeat_path(normalized_job_id).unlink()
    except FileNotFoundError:
        return


def remove_job_directory(job_id: str) -> None:
    job_root = job_root_for_id(job_id)
    if job_root.is_dir():
        shutil.rmtree(job_root)


def remove_job_input(job_id: str) -> None:
    """Drop the raw corpus once a terminal job has produced its reusable exports."""
    job_root = job_root_for_id(job_id)
    if not job_root.is_dir():
        return
    for input_path in job_root.glob("input-*"):
        if input_path.is_file():
            input_path.unlink()


def downloads_root() -> Path:
    return ensure_directory(app_data_root() / "downloads")


def mplconfig_dir() -> Path:
    return ensure_directory(app_data_root() / "mplconfig")


def r_library_dir() -> Path:
    explicit = os.environ.get("IRAMUTEQ_R_LIBS_USER", "").strip()
    if explicit:
        return ensure_directory(Path(explicit).expanduser().resolve())
    return ensure_directory(app_data_root() / "r-library")


def python_site_dir() -> Path:
    explicit = os.environ.get("IRAMUTEQ_PYTHON_SITE_DIR", "").strip()
    if explicit:
        return ensure_directory(Path(explicit).expanduser().resolve())
    return ensure_directory(app_data_root() / "python-site-packages")


def annotation_dictionary_path() -> Path:
    explicit = os.environ.get("IRAMUTEQ_ADD_EXPRESSION_PATH", "").strip()
    if explicit:
        return Path(explicit).expanduser().resolve()
    return app_data_root() / "dictionnaires" / "add_expression_fr.csv"


def next_job_id(prefix: str = "web") -> str:
    return f"{prefix}-{int(time.time() * 1000)}"


def analysis_lock_path() -> Path:
    return app_data_root() / ANALYSIS_LOCK_FILENAME


def write_json_file(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_name(f".{path.name}.{os.getpid()}.{time.time_ns()}.tmp")
    try:
        temp_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        os.replace(temp_path, path)
    finally:
        try:
            temp_path.unlink()
        except FileNotFoundError:
            pass


def read_json_file_with_retry(path: Path) -> Any:
    last_error: OSError | json.JSONDecodeError | None = None
    for attempt in range(JSON_READ_ATTEMPTS):
        try:
            return read_json_file(path)
        except (OSError, json.JSONDecodeError) as error:
            last_error = error
            if attempt + 1 < JSON_READ_ATTEMPTS:
                time.sleep(JSON_READ_RETRY_SECONDS * (attempt + 1))
    if last_error is not None:
        raise last_error
    raise RuntimeError(f"Lecture JSON impossible : {path}")


def try_read_json_file(path: Path) -> Any | None:
    try:
        return read_json_file_with_retry(path)
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        return None


def process_is_running(pid: Any) -> bool:
    try:
        numeric_pid = int(pid)
    except (TypeError, ValueError):
        return False
    if numeric_pid <= 0:
        return False
    if hasattr(os, "waitpid") and hasattr(os, "WNOHANG"):
        try:
            waited_pid, _status = os.waitpid(numeric_pid, os.WNOHANG)
            if waited_pid == numeric_pid:
                return False
        except ChildProcessError:
            pass
        except OSError:
            pass
    try:
        os.kill(numeric_pid, 0)
    except OSError:
        return False
    return True


def analysis_process_is_running(pid: Any) -> bool:
    """Avoid mistaking a reused PID after a container restart for the old job."""
    if not process_is_running(pid):
        return False
    try:
        command = Path(f"/proc/{int(pid)}/cmdline").read_bytes().decode("utf-8", errors="replace")
    except (OSError, ValueError):
        return True
    return "run_job.py" in command


def terminate_analysis_process(pid: Any, grace_seconds: float = 2.0) -> bool:
    try:
        numeric_pid = int(pid)
    except (TypeError, ValueError):
        return True
    if numeric_pid <= 0 or not process_is_running(numeric_pid):
        return True

    pgid = None
    if hasattr(os, "getpgid") and hasattr(os, "killpg"):
        try:
            pgid = os.getpgid(numeric_pid)
        except OSError:
            pgid = None

    def _send(sig: int) -> bool:
        try:
            if pgid is not None:
                os.killpg(pgid, sig)
            else:
                os.kill(numeric_pid, sig)
            return True
        except ProcessLookupError:
            return True
        except OSError:
            return False

    term_sig = getattr(signal, "SIGTERM", None)
    kill_sig = getattr(signal, "SIGKILL", term_sig)

    if term_sig is not None:
        _send(term_sig)
        deadline = time.time() + max(0.2, grace_seconds)
        while time.time() < deadline:
            if not process_is_running(numeric_pid):
                return True
            time.sleep(0.1)

    if kill_sig is not None and process_is_running(numeric_pid):
        _send(kill_sig)
        deadline = time.time() + 1.5
        while time.time() < deadline:
            if not process_is_running(numeric_pid):
                return True
            time.sleep(0.05)

    return not process_is_running(numeric_pid)


def clear_analysis_lock(expected_job_id: str | None = None) -> None:
    lock_path = analysis_lock_path()
    if not lock_path.exists():
        clear_analysis_heartbeat(expected_job_id)
        return

    if expected_job_id:
        payload = try_read_json_file(lock_path)
        current_job_id = str((payload or {}).get("job_id") or "").strip()
        if current_job_id and current_job_id != expected_job_id:
            return

    try:
        lock_path.unlink()
    except FileNotFoundError:
        pass
    clear_analysis_heartbeat(expected_job_id)


def mark_interrupted_analysis(job_id: str, message: str) -> None:
    """Turn a job stopped by a container restart into a readable terminal result."""
    job_root = jobs_root() / job_id
    status_file = job_root / "status.json"
    results_file = job_root / "results.json"
    status_payload = try_read_json_file(status_file) if status_file.exists() else {}
    if not isinstance(status_payload, dict):
        status_payload = {}

    current_state = str(status_payload.get("state") or "").strip().lower()
    if current_state in TERMINAL_JOB_STATES or results_file.exists():
        return

    logs = [str(item) for item in status_payload.get("logs") or [] if str(item).strip()]
    error_log = f"[error] {message}"
    if error_log not in logs:
        logs.append(error_log)
    status_payload.update(
        {
            "job_id": job_id,
            "state": "failed",
            "progress": int(status_payload.get("progress") or 0),
            "message": message,
            "logs": logs,
            "updated_at": int(time.time()),
        }
    )
    write_json_file(status_file, status_payload)
    write_json_file(
        results_file,
        {
            "success": False,
            "job_id": job_id,
            "message": message,
            "logs": logs,
            "status_file": str(status_file),
        },
    )


def recover_interrupted_analysis(job_id: str) -> bool:
    """Recover a persisted job whose runner disappeared with an old container."""
    payload = try_read_json_file(analysis_lock_path())
    if not isinstance(payload, dict) or str(payload.get("job_id") or "").strip() != job_id:
        return False

    created_at = int(payload.get("created_at") or time.time())
    instance_id = str(payload.get("instance_id") or "").strip()
    pid = payload.get("pid")
    job_root = jobs_root() / job_id
    results_file = job_root / "results.json"
    status_file = job_root / "status.json"
    if results_file.exists():
        return False
    status_payload = try_read_json_file(status_file) if status_file.exists() else None
    if isinstance(status_payload, dict):
        state = str(status_payload.get("state") or "").strip().lower()
        if state in TERMINAL_JOB_STATES:
            return False

    message = ""
    if instance_id and instance_id != APP_INSTANCE_ID:
        if analysis_heartbeat_is_fresh(job_id):
            return False
        if time.time() - created_at <= ANALYSIS_REMOTE_START_GRACE_SECONDS:
            return False
        message = "Analyse interrompue après l'arrêt de l'instance de calcul. Relancez-la."
    elif pid and not analysis_process_is_running(pid) and time.time() - created_at > 5:
        message = "Le processus d'analyse s'est arrêté avant la fin du calcul. Relancez l'analyse."

    if not message:
        return False

    mark_interrupted_analysis(job_id, message)
    clear_analysis_lock(expected_job_id=job_id)
    return True


def active_analysis_error_message(lock_payload: dict[str, Any]) -> str:
    job_id = str(lock_payload.get("job_id") or "").strip()
    corpus_name = str(lock_payload.get("corpus_name") or "").strip()
    details = []
    if corpus_name:
        details.append(f"corpus {corpus_name}")
    if job_id:
        details.append(f"job {job_id}")
    suffix = f" ({', '.join(details)})" if details else ""
    return (
        "Une analyse est deja en cours sur le serveur pour IRaMuTeQ Lite"
        f"{suffix}. Attendez sa fin avant d'en lancer une autre."
    )


def current_analysis_lock() -> dict[str, Any] | None:
    lock_path = analysis_lock_path()
    if not lock_path.exists():
        return None

    payload = try_read_json_file(lock_path)
    if not isinstance(payload, dict):
        clear_analysis_lock()
        return None

    job_id = str(payload.get("job_id") or "").strip()
    created_at = int(payload.get("created_at") or time.time())

    if job_id and recover_interrupted_analysis(job_id):
        return None

    if job_id:
        job_root = jobs_root() / job_id
        results_file = job_root / "results.json"
        status_file = job_root / "status.json"

        if results_file.exists():
            clear_analysis_lock(expected_job_id=job_id)
            return None

        status_payload = try_read_json_file(status_file) if status_file.exists() else None
        if isinstance(status_payload, dict):
            state = str(status_payload.get("state") or "").strip().lower()
            if state in TERMINAL_JOB_STATES:
                clear_analysis_lock(expected_job_id=job_id)
                return None

    lock_instance_id = str(payload.get("instance_id") or "").strip()
    if lock_instance_id and lock_instance_id != APP_INSTANCE_ID:
        if (job_id and analysis_heartbeat_is_fresh(job_id)) or time.time() - created_at <= ANALYSIS_REMOTE_START_GRACE_SECONDS:
            return payload

    if analysis_process_is_running(payload.get("pid")):
        return payload

    if payload.get("pid") and time.time() - created_at > 5:
        if job_id:
            mark_interrupted_analysis(
                job_id,
                "Le processus d'analyse s'est arrêté avant la fin du calcul. Relancez l'analyse.",
            )
        clear_analysis_lock(expected_job_id=job_id or None)
        return None

    # Preserve the short pre-launch reservation window: a freshly created lock
    # intentionally has no PID yet until the subprocess is spawned.
    if time.time() - created_at <= ANALYSIS_LOCK_STALE_SECONDS:
        return payload

    clear_analysis_lock(expected_job_id=job_id or None)
    return None


def reserve_analysis_slot(corpus_name: str | None = None, job_id: str | None = None) -> None:
    active_lock = current_analysis_lock()
    if active_lock:
        raise RuntimeError(active_analysis_error_message(active_lock))

    payload = {
        "job_id": str(job_id or "").strip(),
        "pid": None,
        "corpus_name": safe_input_name(corpus_name or "corpus.txt"),
        "instance_id": APP_INSTANCE_ID,
        "created_at": int(time.time()),
    }

    lock_path = analysis_lock_path()
    try:
        fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError as error:
        active_lock = current_analysis_lock()
        if active_lock:
            raise RuntimeError(active_analysis_error_message(active_lock)) from error
        fd = os.open(lock_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)

    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2, ensure_ascii=False)


def activate_analysis_lock(job_id: str, pid: int, corpus_name: str | None = None) -> None:
    write_json_file(
        analysis_lock_path(),
        {
            "job_id": str(job_id or "").strip(),
            "pid": int(pid),
            "corpus_name": safe_input_name(corpus_name or "corpus.txt"),
            "instance_id": APP_INSTANCE_ID,
            "created_at": int(time.time()),
            "updated_at": int(time.time()),
        },
    )


def cancel_python_analysis(job_id: str | None = None, reason: str | None = None) -> dict[str, Any]:
    active_lock = current_analysis_lock()
    requested_job_id = str(job_id or "").strip()
    active_job_id = str((active_lock or {}).get("job_id") or "").strip()

    if active_lock and requested_job_id and active_job_id and requested_job_id != active_job_id:
        raise RuntimeError("Le job actif ne correspond pas au job demande pour l'annulation.")

    target_job_id = requested_job_id or active_job_id
    if not active_lock:
        return {
            "success": True,
            "cancelled": False,
            "jobId": target_job_id,
            "message": "Aucune analyse en cours a annuler.",
        }

    pid = active_lock.get("pid")
    if pid and not terminate_analysis_process(pid):
        raise RuntimeError("Impossible d'interrompre l'analyse en cours sur le serveur.")

    message = str(reason or "").strip() or "Analyse annulee : la page a ete quittee avant la fin du calcul."
    if target_job_id:
        job_root = jobs_root() / target_job_id
        job_root.mkdir(parents=True, exist_ok=True)
        status_file = job_root / "status.json"
        results_file = job_root / "results.json"
        stdout_log = job_root / "stdout.log"
        stderr_log = job_root / "stderr.log"

        status_payload = try_read_json_file(status_file)
        if not isinstance(status_payload, dict):
            status_payload = {}

        results_payload = try_read_json_file(results_file)
        if not isinstance(results_payload, dict):
            results_payload = {}

        logs: list[str] = []
        for source in (status_payload, results_payload):
            for item in source.get("logs") or []:
                line = str(item).strip()
                if line and line not in logs:
                    logs.append(line)
        if message not in logs:
            logs.append(message)

        status_payload.update(
            {
                "job_id": target_job_id,
                "state": "cancelled",
                "progress": int(status_payload.get("progress") or 0),
                "message": message,
                "updated_at": int(time.time()),
                "logs": logs,
            }
        )
        write_json_file(status_file, status_payload)

        results_payload.update(
            {
                "success": False,
                "job_id": target_job_id,
                "message": message,
                "logs": logs,
                "status_file": str(status_file),
                "stdout_log": str(stdout_log),
                "stderr_log": str(stderr_log),
            }
        )
        write_json_file(results_file, results_payload)

    clear_analysis_lock(expected_job_id=target_job_id or None)
    return {
        "success": True,
        "cancelled": True,
        "jobId": target_job_id,
        "message": message,
    }


def safe_input_name(name: str) -> str:
    return (
        Path(str(name or "").strip() or "corpus.txt")
        .name
        .replace("\x00", "")
        or "corpus.txt"
    )


def safe_archive_name(name: str) -> str:
    sanitized = "".join(
        character if character.isalnum() or character in "._-" else "-"
        for character in str(name or "").strip()
    ).strip("-")
    if not sanitized:
        return "resultats.zip"
    if sanitized.endswith(".zip"):
        return sanitized
    return f"{sanitized}.zip"


def nom_base_archive_analyse(record: dict[str, Any]) -> str | None:
    """Nommer les archives CHD et les spécificités à partir de leurs métadonnées."""
    type_analyse = str(record.get("analysisKind") or "").strip().lower()

    if type_analyse == "specificites":
        # Conserver le nom de la forme, accents compris, sans caractères interdits.
        resume = record.get("summary")
        terme = str((resume if isinstance(resume, dict) else {}).get("term") or "").strip()
        terme = unicodedata.normalize("NFC", terme)
        forme = re.sub(r"[^\\w-]+", "-", terme, flags=re.UNICODE).strip("-").lower() or "forme"
        return f"specificité_{forme}"

    if type_analyse != "chd":
        return None

    # Conserver le titre du fichier importé, sans son extension.
    fichier = str(record.get("corpusName") or "corpus.txt").replace(chr(92), "/").split("/")[-1]
    titre = re.sub(r"\\.[^.]+$", "", fichier)
    titre = re.sub(r"[^\\w-]+", "-", unicodedata.normalize("NFC", titre), flags=re.UNICODE)
    titre = titre.strip("-").lower() or "corpus"

    # Le format UTC évite les décalages entre serveur et navigateur.
    horodatage = str(record.get("createdAt") or "").strip()
    try:
        date_analyse = datetime.fromisoformat(horodatage.replace("Z", "+00:00"))
        if date_analyse.tzinfo is None:
            date_analyse = date_analyse.replace(tzinfo=timezone.utc)
        suffixe_date = date_analyse.astimezone(timezone.utc).strftime("%Y-%m-%d_%H-%M")
    except ValueError:
        suffixe_date = "sans-date"

    return f"CHD_{titre}_{suffixe_date}"


def safe_text_name(name: str) -> str:
    sanitized = "".join(
        character if character.isalnum() or character in "._-" else "-"
        for character in str(name or "").strip()
    ).strip("-")
    if not sanitized:
        return "sous-corpus.txt"
    if sanitized.endswith(".txt"):
        return sanitized
    return f"{sanitized}.txt"


def safe_png_name(name: str) -> str:
    sanitized = "".join(
        character if character.isalnum() or character in "._-" else "-"
        for character in str(name or "").strip()
    ).strip("-")
    if not sanitized:
        return "chi2-classes.png"
    if sanitized.endswith(".png"):
        return sanitized
    return f"{sanitized}.png"


def safe_csv_name(name: str) -> str:
    sanitized = "".join(
        character if character.isalnum() or character in "._-" else "-"
        for character in str(name or "").strip()
    ).strip("-")
    if not sanitized:
        return "add_expression_fr.csv"
    if sanitized.endswith(".csv"):
        return sanitized
    return f"{sanitized}.csv"


def next_available_path(directory: Path, filename: str) -> Path:
    candidate = directory / filename
    if not candidate.exists():
        return candidate

    stem = Path(filename).stem or "fichier"
    suffix = Path(filename).suffix
    for index in range(1, 10_000):
        candidate = directory / f"{stem}-{index}{suffix}"
        if not candidate.exists():
            return candidate
    return directory / filename


def resolve_binary_path(env_var: str, fallback_name: str, absolute_candidates: list[str]) -> str:
    explicit = os.environ.get(env_var, "").strip()
    if explicit:
        return explicit

    discovered = shutil.which(fallback_name)
    if discovered:
        return discovered

    for candidate in absolute_candidates:
        path = Path(candidate)
        if path.is_file():
            return str(path)

    return fallback_name


def resolve_rscript() -> str:
    return resolve_binary_path(
        "IRAMUTEQ_RSCRIPT",
        "Rscript",
        [
            "/usr/local/bin/Rscript",
            "/opt/homebrew/bin/Rscript",
            "/Library/Frameworks/R.framework/Resources/bin/Rscript",
            "/usr/bin/Rscript",
        ],
    )


def build_command_env(extra: dict[str, str] | None = None) -> dict[str, str]:
    env = os.environ.copy()
    env.setdefault("LANG", "en_US.UTF-8")
    env.setdefault("LC_CTYPE", "en_US.UTF-8")
    env.setdefault("PYTHONNOUSERSITE", "1")
    env.setdefault("PIP_DISABLE_PIP_VERSION_CHECK", "1")
    env.setdefault("RGL_USE_NULL", "TRUE")
    env["IRAMUTEQ_APP_DATA_DIR"] = str(app_data_root())
    env["IRAMUTEQ_R_LIBS_USER"] = str(r_library_dir())
    env["IRAMUTEQ_PYTHON_SITE_DIR"] = str(python_site_dir())
    env["MPLCONFIGDIR"] = str(mplconfig_dir())
    current_pythonpath = env.get("PYTHONPATH", "").strip()
    env["PYTHONPATH"] = (
        env["IRAMUTEQ_PYTHON_SITE_DIR"]
        if not current_pythonpath
        else env["IRAMUTEQ_PYTHON_SITE_DIR"] + os.pathsep + current_pythonpath
    )
    if extra:
        env.update({key: str(value) for key, value in extra.items() if value is not None})
    return env


def read_json_file(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def try_parse_json(text: str) -> dict[str, Any] | None:
    stripped = (text or "").strip()
    if not stripped:
        return None
    try:
        payload = json.loads(stripped)
    except json.JSONDecodeError:
        return None
    return payload if isinstance(payload, dict) else None


def last_non_empty_line(*texts: str) -> str:
    for text in texts:
        for line in reversed(str(text or "").splitlines()):
            cleaned = line.strip()
            if cleaned:
                return cleaned
    return ""


def process_failure_message(process: subprocess.CompletedProcess[str], fallback: str) -> str:
    return last_non_empty_line(process.stderr, process.stdout) or fallback


def missing_artifacts_message(
    output_dir: Path,
    *,
    job_id: str | None = None,
    status_file: Path | None = None,
    results_file: Path | None = None,
    stdout_log: Path | None = None,
    stderr_log: Path | None = None,
) -> str:
    lines = [
        "L'analyse s'est terminee sans generer d'exports lisibles pour l'interface.",
        f"Dossier d'exports : {output_dir}",
    ]
    if job_id:
        lines.append(f"Job : {job_id}")
    if status_file:
        lines.append(f"Status : {status_file}")
    if results_file:
        lines.append(f"Results : {results_file}")
    if stdout_log:
        lines.append(f"Stdout : {stdout_log}")
    if stderr_log:
        lines.append(f"Stderr : {stderr_log}")
    lines.append(
        "Sur le VPS, cela indique en general un probleme de generation des fichiers cote R/Python, meme si le job a atteint sa fin."
    )
    return "\n".join(lines)


def mime_type_for_path(path: Path) -> str:
    guessed, _encoding = mimetypes.guess_type(str(path))
    return guessed or "application/octet-stream"


def is_text_path(path: Path) -> bool:
    return path.suffix.lower() in TEXT_EXTENSIONS


def collect_artifact_files(output_dir: Path) -> list[dict[str, str]]:
    root = output_dir.resolve()
    artifacts: list[dict[str, str]] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue

        relative_path = path.relative_to(root).as_posix()
        if ".internal" in Path(relative_path).parts:
            continue
        # Exclure le SVG lexical y compris des analyses déjà enregistrées.
        if relative_path == "dendrogramme_chd_profils.svg":
            continue
        mime_type = mime_type_for_path(path)
        if is_text_path(path):
            data = path.read_text(encoding="utf-8", errors="replace")
            encoding = "utf8"
        else:
            data = base64.b64encode(path.read_bytes()).decode("ascii")
            encoding = "base64"

        artifacts.append(
            {
                "relativePath": relative_path,
                "mimeType": mime_type,
                "encoding": encoding,
                "data": data,
            }
        )
    return artifacts


def count_artifact_files(output_dir: Path) -> int:
    root = output_dir.resolve()
    if not root.is_dir():
        return 0
    return sum(
        1
        for path in root.rglob("*")
        if path.is_file() and ".internal" not in path.relative_to(root).parts
    )


def resolve_help_path(relative_path: str) -> Path:
    requested = str(relative_path or "").replace("\\", "/").strip()
    if not requested:
        raise ValueError("Le chemin d'aide est vide.")
    if requested.startswith("/") or ".." in Path(requested).parts:
        raise ValueError("Le chemin d'aide doit rester relatif au dépôt.")
    if requested.startswith("images/"):
        return PROJECT_ROOT / "images" / requested.removeprefix("images/")
    return PROJECT_ROOT / "help" / requested


def create_job_inputs(corpus_name: str, corpus_text: str, config: dict[str, Any], *, prefix: str = "web") -> tuple[str, Path, Path, Path]:
    job_id = next_job_id(prefix=prefix)
    job_root = ensure_directory(jobs_root() / job_id)
    input_path = job_root / f"input-{safe_input_name(corpus_name)}"
    config_path = job_root / "request-config.json"
    input_path.write_text(str(corpus_text or ""), encoding="utf-8")
    write_json_file(config_path, config)
    return job_id, job_root, input_path, config_path


def backend_runner_command(subcommand: str, input_path: Path, config_path: Path, job_id: str) -> list[str]:
    return [
        sys.executable,
        str(PROJECT_ROOT / "backend" / "run_job.py"),
        subcommand,
        "--input",
        str(input_path),
        "--config",
        str(config_path),
        "--output-root",
        str(jobs_root()),
        "--job-id",
        job_id,
    ]


def bootstrap_dependencies() -> dict[str, Any]:
    auto_install = env_truthy("IRAMUTEQ_BOOTSTRAP_AUTO_INSTALL")
    command = [sys.executable, str(PROJECT_ROOT / "backend" / "run_job.py"), "bootstrap"]
    if not auto_install:
        command.append("--check-only")

    process = subprocess.run(
        command,
        cwd=PROJECT_ROOT,
        env=build_command_env(),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    payload = try_parse_json(process.stdout)

    if payload is None:
        return {
            "success": False,
            "message": process_failure_message(process, "Bootstrap des dépendances impossible."),
            "installedNow": [],
            "missingAfter": [],
            "optionalMissing": [],
            "library": None,
            "rscript": resolve_rscript(),
            "python": sys.executable,
        }

    installed_now = [str(item) for item in payload.get("installed_now") or []]
    missing_after = [str(item) for item in payload.get("missing_after") or []]
    optional_missing: list[str] = []
    blocking_missing = missing_after
    blocking_labels = [
        item.split(":", 1)[1] if str(item).startswith("python:") else str(item)
        for item in blocking_missing
    ]
    optional_labels = [item.split(":", 1)[1] for item in optional_missing]

    success = bool(payload.get("success")) or not blocking_missing
    original_message = str(payload.get("message") or "").strip()
    message = original_message
    if success and not message:
        if installed_now:
            message = f"Dépendances prêtes : {', '.join(installed_now)}"
        else:
            message = "Dépendances R/Python déjà disponibles."
    elif not success and blocking_labels:
        message = f"Dépendances requises encore manquantes : {', '.join(blocking_labels)}."
    elif not success and not message:
        message = "Certaines dépendances requises restent manquantes."

    return {
        "success": success,
        "message": message,
        "detailsMessage": original_message if original_message and original_message != message else "",
        "installedNow": installed_now,
        "missingAfter": blocking_missing,
        "blockingMessage": message if not success else "",
        "optionalMissing": optional_missing,
        "optionalMessage": "",
        "library": payload.get("library"),
        "rscript": payload.get("rscript") or resolve_rscript(),
        "python": payload.get("python") or sys.executable,
    }



# Les seuls paramètres pouvant modifier la préparation, avant toute classification.
# Les réglages de k, mincl et max_formes ne modifient pas ces effectifs.
PREPARATION_CONFIG_KEYS = (
    "segment_size", "mode_segmentation", "segmenter_sur_ponctuation_forte",
    "iramuteq_classif_mode", "iramuteq_rst1", "iramuteq_rst2",
    "min_docfreq", "source_dictionnaire", "spacy_model", "spacy_batch_size",
    "lexique_utiliser_lemmes", "expression_utiliser_dictionnaire",
    "methode_dictionnaire_expressions", "utiliser_add_expression",
    "expression_annotations", "nettoyage_caracteres", "supprimer_ponctuation",
    "supprimer_chiffres", "supprimer_apostrophes", "remplacer_tirets_espaces",
    "retirer_stopwords", "filtrage_morpho", "pos_lexique_a_conserver",
    "morpho_exclure_etre_verbe", "morpho_exclure_avoir_verbe",
    "morpho_forcer_verbes_sup", "morpho_conserver_hors_lexique",
    "labbe_pretraitement_iramuteq",
)


def preparation_configuration(config: dict[str, Any]) -> dict[str, Any]:
    """Isoler les options affectant la segmentation et les comptages lexicaux."""
    options = {key: config.get(key) for key in PREPARATION_CONFIG_KEYS}
    # En mode simple, les tailles RST du mode double ne modifient pas le corpus.
    if options.get("iramuteq_classif_mode") != "double":
        options["iramuteq_classif_mode"] = "simple"
        options["iramuteq_rst1"] = 12
        options["iramuteq_rst2"] = 14
    return options


def preparation_signature(corpus_text: str, config: dict[str, Any]) -> str:
    """Empreinte commune à la préparation et à la future CHD."""
    options = preparation_configuration(config)
    if options.get("utiliser_add_expression"):
        dictionary_file = annotation_dictionary_path()
        options["annotation_dictionary_sha256"] = (
            hashlib.sha256(dictionary_file.read_bytes()).hexdigest()
            if dictionary_file.is_file() else ""
        )
    empreinte = hashlib.sha256()
    # Invalider les préparations antérieures et les versions modifiées du moteur
    # lexical. Un redéploiement du pipeline ne doit jamais réutiliser une matrice
    # calculée avec une version antérieure du filtrage morphosyntaxique.
    empreinte.update(b"pipeline-lexical-v4\\0")
    chemin_pipeline = PROJECT_ROOT / "backend" / "r" / "pipeline_pretraitement.R"
    empreinte.update(hashlib.sha256(chemin_pipeline.read_bytes()).digest())
    empreinte.update(str(corpus_text).encode("utf-8"))
    empreinte.update(b"\\0")
    empreinte.update(json.dumps(options, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    return empreinte.hexdigest()


def preparation_metadata(job_id: str) -> dict[str, Any]:
    path = job_root_for_id(job_id) / "preparation-meta.json"
    payload = try_read_json_file(path)
    if not isinstance(payload, dict) or payload.get("type") != "preparation_corpus":
        raise FileNotFoundError("Préparation du corpus introuvable.")
    return payload


def nettoyer_anciennes_preparations(owner_hash: str) -> None:
    """Limiter l'espace occupé par les matrices RDS préparatoires du serveur."""
    preparations = []
    for metadata_file in jobs_root().glob("prep-*/preparation-meta.json"):
        metadata = try_read_json_file(metadata_file)
        if not isinstance(metadata, dict) or metadata.get("ownerHash") != owner_hash:
            continue
        if process_is_running(metadata.get("pid")):
            continue
        preparations.append((float(metadata.get("createdAt") or 0), metadata_file.parent))
    preparations.sort(key=lambda item: item[0], reverse=True)
    for position, (created_at, dossier) in enumerate(preparations):
        if position >= 2 or time.time() - created_at > 24 * 3600:
            shutil.rmtree(dossier, ignore_errors=True)


def start_corpus_preparation(
    corpus_name: str, corpus_text: str, config: dict[str, Any], owner_hash: str
) -> dict[str, Any]:
    """Lancer un prétraitement séparé, sans réserver ni démarrer de CHD."""
    if not str(corpus_text or "").strip():
        raise ValueError("Le corpus importé est vide.")
    signature = preparation_signature(corpus_text, config)
    nettoyer_anciennes_preparations(owner_hash)
    # Réutiliser une préparation achevée de même propriétaire et mêmes paramètres.
    # Cela évite de relancer la tokenisation lorsque le corpus est réimporté.
    for dossier_meta in jobs_root().glob("prep-*/preparation-meta.json"):
        donnees = try_read_json_file(dossier_meta)
        if not isinstance(donnees, dict):
            continue
        if donnees.get("ownerHash") != owner_hash or donnees.get("signature") != signature:
            continue
        dossier = dossier_meta.parent
        identifiant_existant = dossier.name
        cache_existant = dossier / "exports" / "preparation_corpus.rds"
        resultat_existant = try_read_json_file(dossier / "results.json")
        if (
            cache_existant.is_file() and isinstance(resultat_existant, dict)
            and resultat_existant.get("success") and isinstance(resultat_existant.get("summary"), dict)
        ):
            return {
                "jobId": identifiant_existant,
                "reused": "completed",
                "summary": resultat_existant["summary"],
            }
    if current_analysis_lock():
        raise RuntimeError("Une analyse est déjà en cours : préparation différée.")
    lock = app_data_root() / "preparation-corpus-active.json"
    if lock.is_file():
        running = try_read_json_file(lock)
        running_job = str(running.get("jobId") or "") if isinstance(running, dict) else ""
        donnees_finies = (
            (job_root_for_id(running_job) / "results.json").is_file()
            if running_job else False
        )
        if isinstance(running, dict) and not donnees_finies and process_is_running(running.get("pid")):
            if running.get("signature") == signature and running.get("ownerHash") == owner_hash:
                return {"jobId": str(running["jobId"]), "reused": "running"}
            raise RuntimeError("Une autre préparation du corpus est déjà en cours.")
        lock.unlink(missing_ok=True)

    job_id, job_dir, input_path, config_path = create_job_inputs(
        corpus_name, corpus_text, config, prefix="prep"
    )
    write_json_file(job_dir / "preparation-meta.json", {
        "type": "preparation_corpus", "signature": signature,
        "ownerHash": owner_hash, "createdAt": time.time(),
    })
    command = [
        resolve_rscript(), str(PROJECT_ROOT / "backend" / "r" / "run_iramuteq_batch.R"),
        "--mode", "prepare_corpus",
        "--input", str(input_path), "--config", str(config_path),
        "--output-dir", str(ensure_directory(job_dir / "exports")),
        "--status-file", str(job_dir / "status.json"),
        "--results-file", str(job_dir / "results.json"),
    ]
    try:
        # Envoi asynchrone : le navigateur interroge le statut pendant la tokenisation.
        with (job_dir / "preparation-stdout.log").open("w", encoding="utf-8") as sortie, (
            job_dir / "preparation-stderr.log"
        ).open("w", encoding="utf-8") as erreurs:
            process = subprocess.Popen(
                command, cwd=PROJECT_ROOT,
                env=build_command_env({
                    "IRAMUTEQ_ADD_EXPRESSION_PATH": str(annotation_dictionary_path())
                }),
                stdout=sortie, stderr=erreurs, start_new_session=True,
            )
        metadata = preparation_metadata(job_id)
        metadata["pid"] = process.pid
        write_json_file(job_dir / "preparation-meta.json", metadata)
        write_json_file(lock, {
            "jobId": job_id, "pid": process.pid,
            "signature": signature, "ownerHash": owner_hash,
        })
    except Exception:
        shutil.rmtree(job_dir, ignore_errors=True)
        raise
    return {"jobId": job_id, "reused": "new"}


def read_corpus_preparation_status(job_id: str, owner_hash: str) -> dict[str, Any]:
    """Lire le résultat d'une préparation appartenant à la session."""
    metadata = preparation_metadata(job_id)
    if metadata.get("ownerHash") != owner_hash:
        raise FileNotFoundError("Préparation du corpus introuvable.")
    job_dir = job_root_for_id(job_id)
    status = try_read_json_file(job_dir / "status.json") or {}
    result = try_read_json_file(job_dir / "results.json")
    alive = process_is_running(metadata.get("pid"))
    if isinstance(result, dict):
        state = "completed" if result.get("success") else "failed"
        payload = {
            "jobId": job_id, "completed": True, "success": bool(result.get("success")),
            "state": state, "summary": result.get("summary"),
            "message": str(result.get("message") or status.get("message") or ""),
            "progress": 100,
        }
    elif not alive:
        payload = {
            "jobId": job_id, "completed": True, "success": False,
            "state": "failed", "summary": None, "progress": 100,
            "message": str(status.get("message") or "Préparation interrompue."),
        }
    else:
        payload = {
            "jobId": job_id, "completed": False, "success": False,
            "state": str(status.get("state") or "running"), "summary": None,
            "progress": int(status.get("progress") or 0),
            "message": str(status.get("message") or "Préparation du corpus en cours."),
        }
    return payload


def interrompre_preparation_pour_analyse() -> None:
    """Éviter deux gros prétraitements R simultanés sur le serveur partagé."""
    verrou = app_data_root() / "preparation-corpus-active.json"
    active = try_read_json_file(verrou)
    if not isinstance(active, dict):
        return
    job_id = str(active.get("jobId") or "")
    if job_id and (job_root_for_id(job_id) / "results.json").is_file():
        verrou.unlink(missing_ok=True)
        return
    pid = active.get("pid")
    if process_is_running(pid):
        try:
            # La commande du processus doit correspondre au prétraitement attendu.
            commande = Path(f"/proc/{int(pid)}/cmdline").read_bytes()
            if b"run_iramuteq_batch.R" in commande and b"prepare_corpus" in commande:
                os.kill(int(pid), signal.SIGTERM)
        except (OSError, ValueError, TypeError):
            pass
    verrou.unlink(missing_ok=True)


def config_with_preparation_cache(
    corpus_text: str, config: dict[str, Any], owner_hash: str | None
) -> dict[str, Any]:
    """N'accepter le cache que pour le même corpus, les mêmes options et le même propriétaire."""
    settings = dict(config)
    settings.pop("preparation_cache_fichier", None)
    preview_id = str(settings.pop("preparation_cache_id", "") or "").strip()
    if not preview_id or not owner_hash:
        return settings
    try:
        meta = preparation_metadata(preview_id)
        cache = job_root_for_id(preview_id) / "exports" / "preparation_corpus.rds"
        status = read_corpus_preparation_status(preview_id, owner_hash)
        if (
            meta.get("ownerHash") == owner_hash
            and meta.get("signature") == preparation_signature(corpus_text, settings)
            and status.get("success") and cache.is_file()
        ):
            settings["preparation_cache_fichier"] = str(cache.resolve())
    except (OSError, ValueError, FileNotFoundError):
        pass
    return settings


def run_python_analysis(corpus_name: str, corpus_text: str, config: dict[str, Any]) -> dict[str, Any]:
    job_id, _job_root, input_path, config_path = create_job_inputs(corpus_name, corpus_text, config)
    process = subprocess.run(
        backend_runner_command("run", input_path, config_path, job_id),
        cwd=PROJECT_ROOT,
        env=build_command_env({"IRAMUTEQ_ADD_EXPRESSION_PATH": str(annotation_dictionary_path())}),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    payload = try_parse_json(process.stdout)
    if payload is None:
        raise RuntimeError(process_failure_message(process, "Le job Python n'a pas renvoyé de JSON lisible."))
    if not process.returncode == 0 or not payload.get("success"):
        message = str(payload.get("message") or "").strip() or process_failure_message(
            process,
            "Le job Python a échoué.",
        )
        logs = payload.get("logs") or []
        if logs:
            message = "\n".join([message, *[str(item) for item in logs if item]])
        raise RuntimeError(message)

    output_dir = str(payload.get("output_dir") or "").strip()
    if not output_dir:
        raise RuntimeError("Le job Python n'a pas renvoyé de dossier d'exports.")

    output_dir_path = Path(output_dir).resolve()
    artifact_files = collect_artifact_files(output_dir_path) if output_dir_path.is_dir() else []
    if not artifact_files:
        raise RuntimeError(
            missing_artifacts_message(
                output_dir_path,
                job_id=str(payload.get("job_id") or job_id),
                status_file=Path(str(payload.get("status_file") or "")) if payload.get("status_file") else None,
                results_file=job_root / "results.json",
                stdout_log=Path(str(payload.get("stdout_log") or "")) if payload.get("stdout_log") else None,
                stderr_log=Path(str(payload.get("stderr_log") or "")) if payload.get("stderr_log") else None,
            )
        )
    return {
        "success": True,
        "jobId": str(payload.get("job_id") or job_id),
        "outputDir": str(output_dir_path),
        "summary": payload.get("summary"),
        "logs": payload.get("logs") or [],
        "files": artifact_files,
        "statusFile": payload.get("status_file"),
        "stdoutLog": payload.get("stdout_log"),
        "stderrLog": payload.get("stderr_log"),
    }


def start_python_analysis(
    corpus_name: str, corpus_text: str, config: dict[str, Any], owner_hash: str | None = None
) -> dict[str, str]:
    try:
        config = config_with_preparation_cache(corpus_text, config, owner_hash)
        # La CHD prioritaire ne s'exécute pas en parallèle d'une préparation exploratoire.
        interrompre_preparation_pour_analyse()
        job_id, job_root, input_path, config_path = create_job_inputs(corpus_name, corpus_text, config)
        reserve_analysis_slot(corpus_name, job_id=job_id)
        active_lock = current_analysis_lock()
        if not active_lock or str(active_lock.get("job_id") or "").strip() != job_id:
            raise RuntimeError("Analyse annulee avant le lancement du job.")
        process = subprocess.Popen(
            backend_runner_command("run", input_path, config_path, job_id),
            cwd=PROJECT_ROOT,
            env=build_command_env({"IRAMUTEQ_ADD_EXPRESSION_PATH": str(annotation_dictionary_path())}),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        status_payload = try_read_json_file(job_root / "status.json")
        if isinstance(status_payload, dict) and str(status_payload.get("state") or "").strip().lower() == "cancelled":
            terminate_analysis_process(process.pid)
            clear_analysis_lock(expected_job_id=job_id)
            raise RuntimeError("Analyse annulee avant le lancement complet du job.")
        activate_analysis_lock(job_id, process.pid, corpus_name)
        status_payload = try_read_json_file(job_root / "status.json")
        if isinstance(status_payload, dict) and str(status_payload.get("state") or "").strip().lower() == "cancelled":
            terminate_analysis_process(process.pid)
            clear_analysis_lock(expected_job_id=job_id)
            raise RuntimeError("Analyse annulee pendant le demarrage du job.")
    except Exception:
        clear_analysis_lock(expected_job_id=locals().get("job_id"))
        raise
    return {
        "jobId": job_id,
        "statusFile": str(job_root / "status.json"),
        "resultsFile": str(job_root / "results.json"),
    }


def read_python_analysis_status(job_id: str, *, include_files: bool = True) -> dict[str, Any]:
    if not str(job_id or "").strip():
        raise ValueError("Identifiant de job manquant.")

    job_id = str(job_id).strip()
    recover_interrupted_analysis(job_id)
    job_root = job_root_for_id(job_id)

    status_file = job_root / "status.json"
    results_file = job_root / "results.json"
    stdout_log = job_root / "stdout.log"
    stderr_log = job_root / "stderr.log"

    if not status_file.exists():
        return {
            "jobId": job_id,
            "state": "queued",
            "progress": 0,
            "message": "Initialisation du job.",
            "logs": [],
            "completed": False,
            "success": False,
            "outputDir": None,
            "summary": None,
            "files": [],
            "artifactCount": 0,
            "statusFile": str(status_file),
            "resultsFile": str(results_file),
            "stdoutLog": str(stdout_log),
            "stderrLog": str(stderr_log),
        }

    status = try_read_json_file(status_file)
    if not isinstance(status, dict):
        return {
            "jobId": job_id,
            "state": "running",
            "progress": 0,
            "message": "Mise a jour du suivi en cours. Nouvelle tentative automatique.",
            "logs": [],
            "completed": False,
            "success": False,
            "outputDir": None,
            "summary": None,
            "files": [],
            "artifactCount": 0,
            "statusFile": str(status_file),
            "resultsFile": str(results_file),
            "stdoutLog": str(stdout_log),
            "stderrLog": str(stderr_log),
        }
    state = str(status.get("state") or "running")
    progress = int(status.get("progress") or 0)
    message = str(status.get("message") or "")
    logs = [str(item) for item in status.get("logs") or [] if str(item).strip()]

    if not results_file.exists():
        return {
            "jobId": job_id,
            "state": state,
            "progress": progress,
            "message": message,
            "logs": logs,
            "completed": False,
            "success": False,
            "outputDir": None,
            "summary": None,
            "files": [],
            "artifactCount": 0,
            "statusFile": str(status_file),
            "resultsFile": str(results_file),
            "stdoutLog": str(stdout_log),
            "stderrLog": str(stderr_log),
        }

    result_payload = try_read_json_file(results_file)
    if not isinstance(result_payload, dict):
        return {
            "jobId": job_id,
            "state": state,
            "progress": progress,
            "message": "Finalisation des resultats en cours. Nouvelle tentative automatique.",
            "logs": logs,
            "completed": False,
            "success": False,
            "outputDir": None,
            "summary": None,
            "files": [],
            "artifactCount": 0,
            "statusFile": str(status_file),
            "resultsFile": str(results_file),
            "stdoutLog": str(stdout_log),
            "stderrLog": str(stderr_log),
        }
    success = bool(result_payload.get("success"))
    output_dir = result_payload.get("output_dir")
    files: list[dict[str, str]] = []
    artifact_count = 0
    if success and output_dir:
        output_dir_path = Path(str(output_dir)).resolve()
        if output_dir_path.is_dir():
            artifact_count = count_artifact_files(output_dir_path)
            if include_files:
                files = collect_artifact_files(output_dir_path)
        if not artifact_count:
            success = False
            message = missing_artifacts_message(
                output_dir_path,
                job_id=str(result_payload.get("job_id") or job_id),
                status_file=Path(str(result_payload.get("status_file") or status_file)),
                results_file=results_file,
                stdout_log=Path(str(result_payload.get("stdout_log") or stdout_log)),
                stderr_log=Path(str(result_payload.get("stderr_log") or stderr_log)),
            )
            if message not in logs:
                logs = [*logs, message]

    clear_analysis_lock(expected_job_id=job_id)

    return {
        "jobId": job_id,
        "state": state,
        "progress": max(progress, 100),
        "message": str(result_payload.get("message") or message),
        "logs": [str(item) for item in result_payload.get("logs") or logs if str(item).strip()],
        "completed": True,
        "success": success,
        "outputDir": str(Path(output_dir).resolve()) if output_dir else None,
        "summary": result_payload.get("summary"),
        "files": files,
        "artifactCount": artifact_count,
        "statusFile": str(result_payload.get("status_file") or status_file),
        "resultsFile": str(results_file),
        "stdoutLog": str(result_payload.get("stdout_log") or stdout_log),
        "stderrLog": str(result_payload.get("stderr_log") or stderr_log),
    }


def preview_simi_terms(corpus_name: str, corpus_text: str, config: dict[str, Any]) -> dict[str, Any]:
    job_id, _job_root, input_path, config_path = create_job_inputs(corpus_name, corpus_text, config)
    process = subprocess.run(
        backend_runner_command("preview-simi-terms", input_path, config_path, job_id),
        cwd=PROJECT_ROOT,
        env=build_command_env({"IRAMUTEQ_ADD_EXPRESSION_PATH": str(annotation_dictionary_path())}),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    payload = try_parse_json(process.stdout)
    if payload is None:
        raise RuntimeError(
            process_failure_message(process, "La prévisualisation des termes de similitudes a échoué.")
        )
    if not process.returncode == 0 or not payload.get("success"):
        message = str(payload.get("message") or "").strip() or process_failure_message(
            process,
            "La prévisualisation des termes de similitudes a échoué.",
        )
        logs = payload.get("logs") or []
        if logs:
            message = "\n".join([message, *[str(item) for item in logs if item]])
        raise RuntimeError(message)

    return {
        "success": True,
        "jobId": str(payload.get("job_id") or job_id),
        "terms": payload.get("terms") or [],
        "orderedTerms": payload.get("ordered_terms") or [],
        "logs": payload.get("logs") or [],
        "statusFile": payload.get("status_file"),
        "stdoutLog": payload.get("stdout_log"),
        "stderrLog": payload.get("stderr_log"),
    }


def run_chd_action(output_dir: str, action: str, term: str, class_label: str | None = None) -> dict[str, Any]:
    output_dir_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_dir_path.is_dir():
        raise FileNotFoundError("Le dossier d'exports est introuvable pour cette action CHD.")

    safe_action = str(action or "").strip()
    if safe_action not in {"chi2-class", "segments-class", "segments-all-classes", "formes-associees"}:
        raise ValueError("Action CHD non reconnue.")

    safe_term = str(term or "").strip()
    if not safe_term:
        raise ValueError("La forme sélectionnée est vide.")

    command = [
        resolve_rscript(),
        "--vanilla",
        str(PROJECT_ROOT / "backend" / "r" / "actions.R"),
        "--output-dir",
        str(output_dir_path),
        "--action",
        safe_action,
        "--term",
        safe_term,
    ]
    if class_label and str(class_label).strip():
        command.extend(["--class", str(class_label).strip()])

    process = subprocess.run(
        command,
        cwd=PROJECT_ROOT,
        env=build_command_env(),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    payload = try_parse_json(process.stdout)
    if payload is None:
        raise RuntimeError(process_failure_message(process, "La réponse R est illisible."))
    if not process.returncode == 0 or not payload.get("success"):
        message = str(payload.get("message") or "").strip()
        if not message:
            logs = payload.get("logs") or []
            if logs:
                message = str(logs[-1])
        raise RuntimeError(message or process_failure_message(process, "L'action CHD a échoué."))
    return payload


def _specificities_source_path(output_dir: str) -> Path:
    output_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_path.is_dir():
        raise FileNotFoundError("Le dossier d'exports de la CHD est introuvable.")
    source_path = output_path / ".internal" / "source_specificites.rds"
    if not source_path.is_file():
        raise FileNotFoundError(
            "Cette analyse ne contient pas les données nécessaires aux spécificités. Relancez la CHD avec cette version."
        )
    return source_path


def _run_specificities_r(arguments: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [
            resolve_rscript(),
            "--vanilla",
            str(PROJECT_ROOT / "backend" / "r" / "run_specificites.R"),
            *arguments,
        ],
        cwd=PROJECT_ROOT,
        env=build_command_env(),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def describe_specificities(output_dir: str) -> dict[str, Any]:
    source_path = _specificities_source_path(output_dir)
    process = _run_specificities_r(["--mode", "describe", "--source", str(source_path)])
    payload = try_parse_json(process.stdout)
    if payload is None or process.returncode != 0 or not payload.get("success"):
        message = str((payload or {}).get("message") or "").strip()
        raise RuntimeError(message or process_failure_message(process, "Lecture des modalités impossible."))
    return payload


def run_specificities_analysis(
    parent_output_dir: str,
    *,
    term: str,
    variable: str,
    index: str = "hypergeo",
) -> dict[str, Any]:
    source_path = _specificities_source_path(parent_output_dir)
    safe_term = str(term or "").strip()
    safe_variable = str(variable or "").strip()
    safe_index = str(index or "hypergeo").strip().lower()
    if not safe_term:
        raise ValueError("Le terme sélectionné est vide.")
    if not safe_variable:
        raise ValueError("Sélectionnez une variable ou les classes CHD.")
    if safe_index not in {"hypergeo", "chi2"}:
        raise ValueError("Indice de spécificité non reconnu.")
    job_id = next_job_id("spec")
    job_root = ensure_directory(jobs_root() / job_id)
    export_dir = ensure_directory(job_root / "exports")
    status_file = job_root / "status.json"
    results_file = job_root / "results.json"
    stdout_log = job_root / "stdout.log"
    stderr_log = job_root / "stderr.log"
    started_at = int(time.time())
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "running",
            "progress": 20,
            "message": "Calcul des spécificités par modalité.",
            "logs": [f"Analyse des spécificités de « {safe_term} »."],
            "created_at": started_at,
            "updated_at": started_at,
        },
    )

    process = _run_specificities_r(
        [
            "--mode", "calculate",
            "--source", str(source_path),
            "--output-dir", str(export_dir),
            "--term", safe_term,
            "--variable", safe_variable,
            "--index", safe_index,
        ]
    )
    stdout_log.write_text(process.stdout, encoding="utf-8")
    stderr_log.write_text(process.stderr, encoding="utf-8")
    payload = try_parse_json(process.stdout)
    if payload is None or process.returncode != 0 or not payload.get("success"):
        message = str((payload or {}).get("message") or "").strip()
        message = message or process_failure_message(process, "Le calcul des spécificités a échoué.")
        logs = [f"[error] {message}"]
        write_json_file(
            status_file,
            {
                "job_id": job_id,
                "state": "failed",
                "progress": 100,
                "message": message,
                "logs": logs,
                "created_at": started_at,
                "updated_at": int(time.time()),
            },
        )
        write_json_file(results_file, {"success": False, "job_id": job_id, "message": message, "logs": logs})
        raise RuntimeError(message)

    summary = payload.get("summary") or {}
    logs = [
        f"Spécificités calculées pour « {safe_term} ».",
        f"Variable : {summary.get('variable_label') or safe_variable}.",
        f"Indice : {summary.get('index_label') or safe_index}.",
    ]
    result_payload = {
        "success": True,
        "job_id": job_id,
        "output_dir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "status_file": str(status_file),
        "stdout_log": str(stdout_log),
        "stderr_log": str(stderr_log),
    }
    write_json_file(results_file, result_payload)
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "completed",
            "progress": 100,
            "message": "Analyse des spécificités terminée.",
            "logs": logs,
            "summary": summary,
            "created_at": started_at,
            "updated_at": int(time.time()),
        },
    )
    return {
        "success": True,
        "jobId": job_id,
        "outputDir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "files": collect_artifact_files(export_dir),
        "artifactCount": count_artifact_files(export_dir),
    }


def _chronology_source_path(output_dir: str) -> Path:
    output_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_path.is_dir():
        raise FileNotFoundError("Le dossier d'exports de la CHD est introuvable.")
    source_path = output_path / ".internal" / "source_specificites.rds"
    if not source_path.is_file():
        raise FileNotFoundError(
            "Cette analyse ne contient pas les données nécessaires à l'analyse chronologique. "
            "Relancez la CHD avec cette version."
        )
    return source_path


def _run_chronology_r(arguments: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [
            resolve_rscript(),
            "--vanilla",
            str(PROJECT_ROOT / "backend" / "r" / "run_analyse_chrono.R"),
            *arguments,
        ],
        cwd=PROJECT_ROOT,
        env=build_command_env(),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def describe_chronology(output_dir: str) -> dict[str, Any]:
    source_path = _chronology_source_path(output_dir)
    process = _run_chronology_r(["--mode", "describe", "--source", str(source_path)])
    payload = try_parse_json(process.stdout)
    if payload is None or process.returncode != 0 or not payload.get("success"):
        message = str((payload or {}).get("message") or "").strip()
        raise RuntimeError(message or process_failure_message(process, "Lecture des variables chronologiques impossible."))
    return payload


def run_chronology_analysis(
    parent_output_dir: str,
    *,
    analysis_mode: str,
    time_variable: str,
    comparison_variable: str,
) -> dict[str, Any]:
    source_path = _chronology_source_path(parent_output_dir)
    safe_analysis_mode = str(analysis_mode or "crossed").strip().lower()
    safe_time_variable = str(time_variable or "").strip()
    safe_comparison_variable = str(comparison_variable or "").strip()
    if safe_analysis_mode not in {"crossed", "iramuteq"}:
        raise ValueError("Mode d'analyse chronologique non reconnu.")
    if not safe_time_variable:
        raise ValueError("Sélectionnez une variable temporelle.")
    if safe_analysis_mode == "crossed" and not safe_comparison_variable:
        raise ValueError("Sélectionnez une variable de comparaison.")
    if safe_analysis_mode == "crossed" and safe_time_variable == safe_comparison_variable:
        raise ValueError("Les deux variables sélectionnées doivent être différentes.")
    analysis_label = (
        "Vue chronologique IRaMuTeQ"
        if safe_analysis_mode == "iramuteq"
        else "Analyse chronologique croisée"
    )

    job_id = next_job_id("chrono")
    job_root = ensure_directory(jobs_root() / job_id)
    export_dir = ensure_directory(job_root / "exports")
    status_file = job_root / "status.json"
    results_file = job_root / "results.json"
    stdout_log = job_root / "stdout.log"
    stderr_log = job_root / "stderr.log"
    started_at = int(time.time())
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "running",
            "progress": 20,
            "message": f"Calcul : {analysis_label}.",
            "logs": [
                (
                    "Lecture des classes CHD selon la variable étoilée sélectionnée."
                    if safe_analysis_mode == "iramuteq"
                    else "Croisement des classes CHD avec les deux variables étoilées sélectionnées."
                )
            ],
            "created_at": started_at,
            "updated_at": started_at,
        },
    )

    process = _run_chronology_r(
        [
            "--mode", "calculate",
            "--source", str(source_path),
            "--output-dir", str(export_dir),
            "--analysis-mode", safe_analysis_mode,
            "--time-variable", safe_time_variable,
            "--comparison-variable", safe_comparison_variable,
        ]
    )
    stdout_log.write_text(process.stdout, encoding="utf-8")
    stderr_log.write_text(process.stderr, encoding="utf-8")
    payload = try_parse_json(process.stdout)
    if payload is None or process.returncode != 0 or not payload.get("success"):
        message = str((payload or {}).get("message") or "").strip()
        message = message or process_failure_message(process, "L'analyse chronologique croisée a échoué.")
        logs = [f"[error] {message}"]
        write_json_file(
            status_file,
            {
                "job_id": job_id,
                "state": "failed",
                "progress": 100,
                "message": message,
                "logs": logs,
                "created_at": started_at,
                "updated_at": int(time.time()),
            },
        )
        write_json_file(results_file, {"success": False, "job_id": job_id, "message": message, "logs": logs})
        raise RuntimeError(message)

    summary = payload.get("summary") or {}
    logs = [
        f"{summary.get('analysis_mode_label') or 'Analyse chronologique'} terminée.",
        f"Variable temporelle : {summary.get('time_variable_label') or safe_time_variable}.",
        f"UCE analysées : {summary.get('n_uce') or 0}.",
    ]
    if safe_analysis_mode == "crossed":
        logs.insert(
            2,
            f"Variable de comparaison : {summary.get('comparison_variable_label') or safe_comparison_variable}.",
        )
    result_payload = {
        "success": True,
        "job_id": job_id,
        "output_dir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "status_file": str(status_file),
        "stdout_log": str(stdout_log),
        "stderr_log": str(stderr_log),
    }
    write_json_file(results_file, result_payload)
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "completed",
            "progress": 100,
            "message": f"{analysis_label} terminée.",
            "logs": logs,
            "summary": summary,
            "created_at": started_at,
            "updated_at": int(time.time()),
        },
    )
    return {
        "success": True,
        "jobId": job_id,
        "outputDir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "files": collect_artifact_files(export_dir),
        "artifactCount": count_artifact_files(export_dir),
    }


def _run_distance_labbe_r(arguments: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [
            resolve_rscript(),
            "--vanilla",
            str(PROJECT_ROOT / "backend" / "r" / "run_distance_labbe.R"),
            *arguments,
        ],
        cwd=PROJECT_ROOT,
        env=build_command_env({"IRAMUTEQ_ADD_EXPRESSION_PATH": str(annotation_dictionary_path())}),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def run_distance_labbe_analysis(
    corpus_name: str,
    corpus_text: str,
    config: dict[str, Any],
    *,
    variable: str,
) -> dict[str, Any]:
    safe_corpus_name = safe_input_name(str(corpus_name or "corpus.txt"))
    safe_corpus_text = str(corpus_text or "")
    if not safe_corpus_text.strip():
        raise ValueError("Importez un corpus avant de calculer la distance intertextuelle.")
    if not isinstance(config, dict):
        raise ValueError("La configuration lexicale doit être un objet JSON.")
    safe_variable = str(variable or "").strip()
    if not safe_variable:
        raise ValueError("Sélectionnez une variable étoilée comportant au moins deux modalités.")

    job_id = next_job_id("labbe")
    job_root = ensure_directory(jobs_root() / job_id)
    input_path = job_root / f"input-{safe_corpus_name}"
    config_path = job_root / "request-config.json"
    input_path.write_text(safe_corpus_text, encoding="utf-8")
    write_json_file(config_path, config)
    export_dir = ensure_directory(job_root / "exports")
    status_file = job_root / "status.json"
    results_file = job_root / "results.json"
    stdout_log = job_root / "stdout.log"
    stderr_log = job_root / "stderr.log"
    started_at = int(time.time())
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "running",
            "progress": 20,
            "message": "Calcul des distances intertextuelles de Labbé.",
            "logs": ["Agrégation de la matrice lexicale selon les modalités sélectionnées."],
            "created_at": started_at,
            "updated_at": started_at,
        },
    )

    process = _run_distance_labbe_r(
        [
            "--input", str(input_path),
            "--config", str(config_path),
            "--output-dir", str(export_dir),
            "--variable", safe_variable,
        ]
    )
    stdout_log.write_text(process.stdout, encoding="utf-8")
    stderr_log.write_text(process.stderr, encoding="utf-8")
    payload = try_parse_json(process.stdout)
    if payload is None or process.returncode != 0 or not payload.get("success"):
        message = str((payload or {}).get("message") or "").strip()
        message = message or process_failure_message(process, "Le calcul des distances intertextuelles a échoué.")
        logs = [f"[error] {message}"]
        write_json_file(
            status_file,
            {
                "job_id": job_id,
                "state": "failed",
                "progress": 100,
                "message": message,
                "logs": logs,
                "created_at": started_at,
                "updated_at": int(time.time()),
            },
        )
        write_json_file(results_file, {"success": False, "job_id": job_id, "message": message, "logs": logs})
        raise RuntimeError(message)

    summary = payload.get("summary") or {}
    logs = [
        "Distance intertextuelle de Labbé calculée.",
        f"Variable : {summary.get('variable_label') or safe_variable}.",
        f"Textes ou modalités comparés : {summary.get('n_textes') or 0}.",
    ]
    result_payload = {
        "success": True,
        "job_id": job_id,
        "output_dir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "status_file": str(status_file),
        "stdout_log": str(stdout_log),
        "stderr_log": str(stderr_log),
    }
    write_json_file(results_file, result_payload)
    write_json_file(
        status_file,
        {
            "job_id": job_id,
            "state": "completed",
            "progress": 100,
            "message": "Distance intertextuelle terminée.",
            "logs": logs,
            "summary": summary,
            "created_at": started_at,
            "updated_at": int(time.time()),
        },
    )
    return {
        "success": True,
        "jobId": job_id,
        "outputDir": str(export_dir),
        "summary": summary,
        "logs": logs,
        "files": collect_artifact_files(export_dir),
        "artifactCount": count_artifact_files(export_dir),
    }


def classify_archive_entry(path: str) -> str:
    normalized = str(path or "").replace("\\", "/")
    if normalized.endswith((".png", ".jpg", ".jpeg")):
        return "graphiques"
    if normalized.endswith(".csv"):
        return "csv"
    if normalized.endswith((".html", ".htm")):
        return "html"
    if normalized.endswith(".txt"):
        return "texte"
    if normalized.endswith(".json"):
        return "json"
    return "autres"


def build_archive_manifest(entries: list[str]) -> str:
    lines = [
        "Archive des resultats IRAMUTEQ Lite",
        "",
        f"Nombre de fichiers: {len(entries)}",
        "",
    ]
    for section in ["csv", "graphiques", "html", "texte", "json", "autres"]:
        section_entries = [entry for entry in entries if classify_archive_entry(entry) == section]
        if not section_entries:
            continue
        lines.append(f"[{section}]")
        lines.extend(f"- {entry}" for entry in section_entries)
        lines.append("")
    return "\n".join(lines)


def build_results_archive(output_dir: Path, root_name: str | None = None) -> bytes:
    # Nommer le dossier extrait comme l'archive quand un nom est demandé.
    root_prefix = (
        safe_archive_name(root_name).removesuffix(".zip")
        if root_name else (output_dir.name or "exports")
    )
    buffer = BytesIO()
    archive_paths: list[str] = []

    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(output_dir.rglob("*")):
            if not path.is_file():
                continue
            relative_path = path.relative_to(output_dir).as_posix()
            if ".internal" in Path(relative_path).parts:
                continue
            if relative_path == "dendrogramme_chd_profils.svg":
                continue
            archive_path = f"{root_prefix}/{relative_path}"
            archive.write(path, archive_path)
            archive_paths.append(archive_path)

        archive.writestr(
            f"{root_prefix}/contenu_archive.txt",
            build_archive_manifest(archive_paths),
        )

    return buffer.getvalue()


def download_results_archive(output_dir: str, archive_name: str | None = None) -> dict[str, str]:
    output_dir_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_dir_path.is_dir():
        raise FileNotFoundError("Le dossier de résultats à télécharger est introuvable.")

    filename = safe_archive_name(archive_name or output_dir_path.name or "resultats.zip")
    payload = build_results_archive(output_dir_path, root_name=filename.removesuffix(".zip"))
    return {
        "filename": filename,
        "mimeType": "application/zip",
        "encoding": "base64",
        "data": base64.b64encode(payload).decode("ascii"),
    }


def save_results_archive(output_dir: str, archive_name: str | None = None) -> dict[str, str]:
    output_dir_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_dir_path.is_dir():
        raise FileNotFoundError("Le dossier de résultats à télécharger est introuvable.")

    filename = safe_archive_name(archive_name or output_dir_path.name or "resultats.zip")
    target_path = next_available_path(downloads_root(), filename)
    target_path.write_bytes(build_results_archive(output_dir_path, root_name=filename.removesuffix(".zip")))
    return {
        "filename": target_path.name,
        "savedPath": str(target_path),
    }


def save_text_export(content: str, filename: str | None = None) -> dict[str, str]:
    target_path = next_available_path(downloads_root(), safe_text_name(filename or "sous-corpus.txt"))
    target_path.write_text(str(content or ""), encoding="utf-8")
    return {
        "filename": target_path.name,
        "savedPath": str(target_path),
    }


def save_png_export(data: str, filename: str | None = None) -> dict[str, str]:
    target_path = next_available_path(downloads_root(), safe_png_name(filename or "chi2-classes.png"))
    target_path.write_bytes(base64.b64decode(str(data or "").encode("ascii")))
    return {
        "filename": target_path.name,
        "savedPath": str(target_path),
    }


def collect_output_artifacts(output_dir: str) -> dict[str, Any]:
    output_dir_path = Path(str(output_dir or "").strip()).expanduser().resolve()
    if not output_dir_path.is_dir():
        raise FileNotFoundError("Le dossier d'exports est introuvable.")
    return {
        "outputDir": str(output_dir_path),
        "files": collect_artifact_files(output_dir_path),
    }


def read_help_file(relative_path: str) -> dict[str, str]:
    path = resolve_help_path(relative_path)
    if not path.is_file():
        raise FileNotFoundError(f"Le fichier d'aide est introuvable : {relative_path}")

    if is_text_path(path):
        encoding = "utf8"
        data = path.read_text(encoding="utf-8", errors="replace")
    else:
        encoding = "base64"
        data = base64.b64encode(path.read_bytes()).decode("ascii")

    return {
        "relativePath": str(relative_path),
        "mimeType": mime_type_for_path(path),
        "encoding": encoding,
        "data": data,
    }


def read_annotation_dictionary_file() -> dict[str, Any]:
    path = annotation_dictionary_path()
    if not path.exists():
        return {
            "path": str(path),
            "exists": False,
            "content": "",
        }
    return {
        "path": str(path),
        "exists": True,
        "content": path.read_text(encoding="utf-8", errors="replace"),
    }


def write_annotation_dictionary_file(content: str) -> dict[str, Any]:
    path = annotation_dictionary_path()
    ensure_directory(path.parent)
    path.write_text(str(content or ""), encoding="utf-8")
    entries_count = sum(1 for line in str(content or "").splitlines()[1:] if line.strip())
    return {
        "path": str(path),
        "entriesCount": entries_count,
    }


def reset_annotation_dictionary_file() -> dict[str, Any]:
    path = annotation_dictionary_path()
    removed = False
    if path.exists():
        path.unlink()
        removed = True
    return {
        "path": str(path),
        "removed": removed,
    }


def save_annotation_dictionary_export(content: str, filename: str | None = None) -> dict[str, str]:
    target_path = next_available_path(downloads_root(), safe_csv_name(filename or "add_expression_fr.csv"))
    target_path.write_text(str(content or ""), encoding="utf-8")
    return {
        "filename": target_path.name,
        "savedPath": str(target_path),
    }


def path_within(candidate: Path, root: Path) -> bool:
    try:
        candidate.relative_to(root)
    except ValueError:
        return False
    return True


def resolve_local_file_path(raw_path: str) -> Path:
    safe_path = str(raw_path or "").strip()
    if not safe_path:
        raise ValueError("Chemin local vide.")

    candidate = Path(safe_path).expanduser()
    if not candidate.is_absolute():
        candidate = PROJECT_ROOT / candidate
    resolved = candidate.resolve()

    allowed_roots = [PROJECT_ROOT.resolve(), app_data_root().resolve()]
    if not any(path_within(resolved, root) for root in allowed_roots):
        raise PermissionError("Accès refusé en dehors des répertoires autorisés.")
    if not resolved.is_file():
        raise FileNotFoundError("Le fichier demandé est introuvable.")
    return resolved
