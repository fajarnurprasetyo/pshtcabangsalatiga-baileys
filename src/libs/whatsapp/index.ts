import { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  type AnyMessageContent,
  type MiscMessageGenerationOptions,
  type WASocket,
} from "baileys";
import pino from "pino";
import qrcode from "qrcode";
import usePrismaAuthState from "./auth";

async function getSocket() {
  return await new Promise<WASocket>(async (resolve, reject) => {
    const { version } = await fetchLatestBaileysVersion();
    const auth = await usePrismaAuthState();

    const socket = makeWASocket({
      version,
      logger: pino({ level: "silent" }),
      auth: auth.state,
      syncFullHistory: false,
      shouldSyncHistoryMessage: () => false,
    });

    socket.ev.on("creds.update", auth.saveCreds);

    socket.ev.on(
      "connection.update",
      async ({ connection, qr, lastDisconnect }) => {
        if (qr) {
          console.log(
            await qrcode.toString(qr, { type: "terminal", small: true }),
          );
          return;
        }

        if (connection === "close") {
          switch ((lastDisconnect?.error as Boom)?.output?.statusCode) {
            case DisconnectReason.restartRequired:
              setTimeout(() => resolve(getSocket()), 100);
              break;
            case DisconnectReason.loggedOut:
              auth.state.keys.clear?.();
              reject(lastDisconnect?.error);
              break;
            default:
              reject(lastDisconnect?.error);
              break;
          }
        }

        if (connection === "open") {
          resolve(socket);
        }
      },
    );
  });
}

export async function initSocket() {
  const socket = await getSocket();
  socket.end(undefined);
}

export async function sendMessage(
  jid: string,
  content: AnyMessageContent,
  options?: MiscMessageGenerationOptions,
) {
  const socket = await getSocket();
  const result = await socket.sendMessage(jid, content, options);
  socket.end(undefined);
  return result;
}
