import prisma from "@/libs/prisma";
import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationState,
} from "baileys";

async function setState(key: string, data: any) {
  const value = JSON.stringify(data, BufferJSON.replacer);
  await prisma.authState.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

async function getState(key: string) {
  const data = await prisma.authState.findUnique({ where: { key } });
  if (data?.value) return JSON.parse(data.value, BufferJSON.reviver);
}

async function removeState(key: string) {
  await prisma.authState.delete({ where: { key } });
}

export default async function usePrismaAuthState(): Promise<{
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
}> {
  const creds = (await getState("creds")) ?? initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data: Record<string, any> = {};

          await Promise.all(
            ids.map(async (id) => {
              let value = await getState(`${type}-${id}`);

              if (type === "app-state-sync-key" && value) {
                value = proto.Message.AppStateSyncKeyData.fromObject(value);
              }

              data[id] = value;
            }),
          );

          return data;
        },
        set: async (data) => {
          const tasks = [];

          for (const category in data) {
            // @ts-expect-error
            for (const id in data[category]) {
              const key = `${category}-${id}`;
              // @ts-expect-error
              const value = data[category][id];
              tasks.push(value ? setState(key, value) : removeState(key));
            }
          }

          await Promise.all(tasks);
        },
        clear: async () => {
          await prisma.authState.deleteMany();
        },
      },
    },
    saveCreds: async () => setState("creds", creds),
  };
}
