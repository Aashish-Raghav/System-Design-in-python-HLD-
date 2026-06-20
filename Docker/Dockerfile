FROM node:24-alpine

ENV MONGO_URI="mongodb://admin:password@mongodb:27017/?authSource=admin"

RUN mkdir -p /home/app
WORKDIR /home/app

COPY ./app .

EXPOSE 3000

CMD ["node", "server.js"]