# Usa una imagen ligera de nginx (servidor web)
FROM nginx:alpine

# Copia los archivos del juego al servidor nginx
COPY . /usr/share/nginx/html

# Expone el puerto 80
EXPOSE 80
