/** What the hub does with a socket: it only ever sends. */
export type LiveReceiver = { send: (data: string) => void };

/** One User's open sockets on this server instance, and the one channel subscription they share. */
export type LiveUser = {
  sockets: Set<LiveReceiver>;
  onMessage: (raw: string) => void;
  subscribed: Promise<void>;
};
