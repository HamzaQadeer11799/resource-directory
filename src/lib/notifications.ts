import { escapeHtml, sendMail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

type NewResponse = {
  id: string;
  title: string;
  surveyTitle: string;
  baseUrl: string;
};

// only the practice name goes in the email; the answers stay behind the admin login
export async function notifyNewResponse(response: NewResponse) {
  try {
    const admins = await prisma.admin.findMany({
      where: { status: "ACTIVE", notifyOnResponse: true },
      select: { email: true },
    });
    if (admins.length === 0) {
      return;
    }

    const link = `${response.baseUrl}/admin/survey/responses/${response.id}`;
    const subject = `New response: ${response.title}`;
    const text = [
      `${response.title} just submitted "${response.surveyTitle}".`,
      `Review it here: ${link}`,
      "",
      "You can turn these emails off on the Admins page.",
    ].join("\n");
    const html = `<p>${escapeHtml(response.title)} just submitted "${escapeHtml(response.surveyTitle)}".</p>
<p><a href="${escapeHtml(link)}">Review the response</a></p>
<p>You can turn these emails off on the Admins page.</p>`;

    // one email each, so admins don't see each other's addresses
    await Promise.all(admins.map((admin) => sendMail({ to: admin.email, subject, text, html })));
  } catch (err) {
    console.error(err);
  }
}
