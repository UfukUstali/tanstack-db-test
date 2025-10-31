export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook("error", (error, e) => {
    const event = e.event!;
    if (
      !(e.tags as string[]).some((t) => t === "request" || t === "response") ||
      event.path.includes("appspecific/com.chrome.devtools.json")
    ) {
      return;
    }

    console.log("[zeiterfassung]", event.path, error);
  });
});
