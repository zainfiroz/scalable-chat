import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';

const publishClient = createClient()
publishClient.connect()

const subscribeClient = createClient()
subscribeClient.connect()

const wss = new WebSocketServer({ port: 8081 })

const subscriptions: {
    [key: string]: {
        ws: WebSocket,
        rooms: string[]
    }
} = {

}

setInterval(() => {
    console.log(subscriptions)
}, 5000)

wss.on('connection', function connection(userSocket) {

    const id = randomId()
    subscriptions[id] = {
        ws: userSocket,
        rooms: []
    }

    userSocket.on('message', function message(data) {
        const parsedMessage = JSON.parse(data as unknown as string)

        if (parsedMessage.type === "SUBSCRIBE") {
            subscriptions[id].rooms.push(parsedMessage.room)
            subscribeClient.subscribe(parsedMessage.room, (message) => {
                Object.keys(subscriptions).forEach((userId) => {
                    const { ws, rooms } = subscriptions[userId]
                    if (rooms.includes(parsedMessage.room)) {
                        ws.send(message)
                    }
                })
            })
        }

        if (parsedMessage.type === "UNSUBSCRIBE") {
            subscriptions[id].rooms = subscriptions[id].rooms.filter(x => x !== parsedMessage.room)
        }

        if (parsedMessage.type === "sendMessage") {
            publishClient.publish(parsedMessage.roomId, parsedMessage.message)
        }
    })
})

function randomId() {
    return Math.random()
}