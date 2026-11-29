if (!import.meta.env.VITE_SERVER_URL) {
  throw new Error(
    "VITE_SERVER_URL environment variable is not set, and is required.",
  );
}

export const SERVER_URL = `${import.meta.env.VITE_SERVER_URL}`;
