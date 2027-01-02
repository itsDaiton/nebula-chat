/** What the hub does with a socket. */
export type LiveReceiver = {
  send: (data: string) => void;
  close: (code: number) => void;
};

/** One User's open sockets on this server instance, and the one channel subscription they share. */
export type LiveUser = {
  /** Oldest first. */
  sockets: Set<LiveReceiver>;
  onMessage: (raw: string) => void;
  subscribed: Promise<void>;
};
