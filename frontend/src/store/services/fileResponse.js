export function createObjectUrlResponseHandler(fallbackMsg) {
  return async (response) => {
    if (!response.ok) {
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { msg: fallbackMsg };
      }
    }

    return URL.createObjectURL(await response.blob());
  };
}
