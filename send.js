const https = require("https");
const fs = require("fs");

const TOKEN = process.env.BOT_TOKEN || require("./config.json").token;
const CHANNEL_ID = process.env.CHANNEL_ID || require("./config.json").channelId;

const args = process.argv.slice(2);
const command = args[0];
const messageId = args[1];

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: "discord.com",
      path: `/api/v10${path}`,
      method,
      headers: {
        "Authorization": `Bot ${TOKEN}`,
        "Content-Type": "application/json",
        ...(payload && { "Content-Length": Buffer.byteLength(payload) }),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, data }));
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function send() {
  const payload = JSON.parse(fs.readFileSync("./payload.json", "utf8"));
  const res = await request("POST", `/channels/${CHANNEL_ID}/messages`, payload);
  if (res.status === 200 || res.status === 201) {
    const msg = JSON.parse(res.data);
    console.log("Message sent successfully!");
    console.log("Message ID:", msg.id);
  } else {
    console.error(`Error ${res.status}:`, res.data);
  }
}

async function edit(id) {
  if (!id) {
    console.error("Usage: node send.js edit <message_id>");
    process.exit(1);
  }
  const payload = JSON.parse(fs.readFileSync("./payload.json", "utf8"));
  const res = await request("PATCH", `/channels/${CHANNEL_ID}/messages/${id}`, payload);
  if (res.status === 200) {
    console.log("Message edited successfully!");
  } else {
    console.error(`Error ${res.status}:`, res.data);
  }
}

async function del(id) {
  if (!id) {
    console.error("Usage: node send.js delete <message_id>");
    process.exit(1);
  }
  const res = await request("DELETE", `/channels/${CHANNEL_ID}/messages/${id}`);
  if (res.status === 204) {
    console.log("Message deleted successfully!");
  } else {
    console.error(`Error ${res.status}:`, res.data);
  }
}

(async () => {
  if (!command || command === "send") {
    await send();
  } else if (command === "edit") {
    await edit(messageId);
  } else if (command === "delete") {
    await del(messageId);
  } else {
    console.log("Commands:");
    console.log("  node send.js               - Send the message");
    console.log("  node send.js edit <id>     - Edit an existing message");
    console.log("  node send.js delete <id>   - Delete a message");
  }
})();
