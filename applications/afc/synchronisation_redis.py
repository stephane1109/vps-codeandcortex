"""Synchronisation de la configuration AFC/ACM indépendamment des sessions."""
import os
import time
import logging

import redis
from ticket_gate import _config, _publish_runtime_config


def synchroniser_configuration():
    """Publier la configuration au démarrage puis à intervalles réguliers."""
    logging.basicConfig(level=logging.INFO)
    try:
        intervalle = max(10, int(os.getenv("APP_TICKET_CONFIG_REFRESH_SECONDS", "60")))
    except ValueError:
        intervalle = 60
    while True:
        client = None
        try:
            url = os.getenv("REDIS_URL", "").strip()
            if not url:
                raise RuntimeError("REDIS_URL absent")
            client = redis.from_url(
                url, decode_responses=True,
                socket_connect_timeout=5, socket_timeout=5,
            )
            _publish_runtime_config(client, _config("afc", "AFC/ACM"))
        except Exception as erreur:
            logging.warning("Synchronisation AFC/ACM impossible (%s), nouvelle tentative dans %s s",
                            type(erreur).__name__, intervalle)
        finally:
            if client is not None:
                try:
                    client.close()
                except Exception:
                    pass
        time.sleep(intervalle)


if __name__ == "__main__":
    synchroniser_configuration()
