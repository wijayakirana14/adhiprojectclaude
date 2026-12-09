import type { Message } from "./resend";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(heading: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f6f4;font-family:Arial,sans-serif;color:#1a1a1a">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:32px">
<h1 style="font-size:20px;margin:0 0 16px">${escapeHtml(heading)}</h1>${bodyHtml}</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p><a href="${escapeHtml(href)}" style="display:inline-block;background:#1a1a1a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px">${escapeHtml(label)}</a></p>`;

export function loginEmail(to: string, link: string, code: string): Message {
  return {
    to,
    subject: `Your AI Notetaker sign-in code: ${code}`,
    html: layout(
      "Sign in to AI Notetaker",
      `${button(link, "Sign in")}<p>Or enter this code:</p><p style="font-size:28px;letter-spacing:6px;font-weight:bold">${escapeHtml(code)}</p>
<p style="color:#666;font-size:13px">The link and code expire in 10 minutes and work once. If you didn't request this, ignore this email.</p>`,
    ),
    text: `Sign in to AI Notetaker\n\nLink: ${link}\nCode: ${code}\n\nBoth expire in 10 minutes and work once.`,
  };
}

export function successEmail(to: string, title: string, url: string): Message {
  return {
    to,
    subject: "Your notes are ready",
    html: layout("Your notes are ready", `<p>${escapeHtml(title)}</p>${button(url, "Open notes")}`),
    text: `Your notes are ready: ${title}\n${url}`,
  };
}

export function failureEmail(to: string, filename: string, reason: string, url: string): Message {
  return {
    to,
    subject: "We couldn't process your recording",
    html: layout(
      "We couldn't process your recording",
      `<p><strong>${escapeHtml(filename)}</strong></p><p>${escapeHtml(reason)}</p>${button(url, "View details")}`,
    ),
    text: `We couldn't process ${filename}.\n${reason}\n${url}`,
  };
}

export function testEmail(to: string): Message {
  return {
    to,
    subject: "AI Notetaker test email",
    html: layout("Test email", "<p>Email delivery is configured correctly.</p>"),
    text: "Email delivery is configured correctly.",
  };
}
