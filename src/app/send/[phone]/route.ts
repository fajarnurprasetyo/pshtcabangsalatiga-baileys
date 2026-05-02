import { sendMessage } from "@/libs/whatsapp";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const JidSchema = z
  .string()
  .regex(/^\d+$/)
  .transform((phone) => `${phone}@s.whatsapp.net`);

const TextContentSchema = z
  .object({
    text: z.string().nonempty(),
    mentions: JidSchema.array().nonempty().optional(),
    contextInfo: z
      .object({
        externalAdReply: z
          .object({
            title: z.string().optional(),
            body: z.string().optional(),
            thumbnailUrl: z.url().optional(),
            sourceUrl: z.url().optional(),
          })
          .strip(),
      })
      .strip()
      .optional(),
  })
  .strip();

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ phone: string }> },
) {
  try {
    const params = await ctx.params;
    const body = await req.json();

    const phone = JidSchema.parse(params.phone);
    const content = TextContentSchema.parse(body);

    const data = await sendMessage(phone, content);
    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    if (err.name === "ZodError") {
      return new NextResponse("Bad Request", { status: 400 });
    }

    console.error(err);

    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
