import {isLivePageReply, type LivePageReply} from '../../../../../packages/live-page/protocol.ts';

const runnerOrigin = import.meta.env.VITE_RUNNER_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');

/** Empty when the site was built without a runner. */
export const livePageUrl = runnerOrigin && `${runnerOrigin}/live/`;

/** The learner's scripts run and hear `submit`, but the page gets no origin: neither progress nor the network is within its reach. */
export const livePageSandbox = 'allow-scripts allow-forms';

/** A page without an origin can be addressed only as `*`; the message holds nothing but the learner's own code. */
export const livePageTarget = '*';

/** Returns the message only when it came from this very frame. */
export function readLivePageReply(event: MessageEvent<unknown>, frame: HTMLIFrameElement | null): LivePageReply | null {
    return frame && event.source === frame.contentWindow && isLivePageReply(event.data) ? event.data : null;
}
