"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = require("ws");
const redis_1 = require("redis");
const publishClient = (0, redis_1.createClient)();
publishClient.connect();
const subscribeClient = (0, redis_1.createClient)();
subscribeClient.connect();
const wss = new ws_1.WebSocketServer({ port: 8081 });
const subscriptions = {};
setInterval(() => {
    console.log(subscriptions);
}, 5000);
wss.on('connection', function connection(userSocket) {
    const id = randomId();
    subscriptions[id] = {
        ws: userSocket,
        rooms: []
    };
    userSocket.on('message', function message(data) {
        const parsedMessage = JSON.parse(data);
        if (parsedMessage.type === "SUBSCRIBE") {
            subscriptions[id].rooms.push(parsedMessage.room);
            subscribeClient.subscribe(parsedMessage.room, (message) => {
                Object.keys(subscriptions).forEach((userId) => {
                    const { ws, rooms } = subscriptions[userId];
                    if (rooms.includes(parsedMessage.room)) {
                        ws.send(message);
                    }
                });
            });
        }
        if (parsedMessage.type === "UNSUBSCRIBE") {
            subscriptions[id].rooms = subscriptions[id].rooms.filter(x => x !== parsedMessage.room);
        }
        if (parsedMessage.type === "sendMessage") {
            publishClient.publish(parsedMessage.roomId, parsedMessage.message);
        }
    });
});
function randomId() {
    return Math.random();
}
