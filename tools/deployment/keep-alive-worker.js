// Cloudflare Worker "rdlearn-keepalive", cron */10 * * * *. It keeps Render Free from sleeping after 15 idle minutes.
export default {
    async scheduled() {
        const response = await fetch('https://rdlearn.onrender.com/api/v1/health');
        if (!response.ok) throw new Error(`Health check failed: ${response.status}`);
    },
};
