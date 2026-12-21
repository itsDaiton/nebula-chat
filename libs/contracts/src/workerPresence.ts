/** Every running worker subscribes to this Redis channel, so its subscriber count is how many workers are awake. */
export const WORKER_PRESENCE_CHANNEL = 'worker-presence';
