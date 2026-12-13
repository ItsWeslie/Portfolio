export async function sendContactMessage(form) {
  const { default: emailjs } = await import("@emailjs/browser");
  return emailjs.send(
    import.meta.env.VITE_EMAILJS_SERVICE_ID,
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
    form,
    { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY },
  );
}
