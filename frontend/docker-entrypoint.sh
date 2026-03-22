#!/bin/sh
# Railway $PORT ni nginx ga uzatish
PORT=${PORT:-80}
sed -i "s/listen 80;/listen $PORT;/" /etc/nginx/conf.d/default.conf
exec "$@"
