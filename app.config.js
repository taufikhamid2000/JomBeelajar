// Adds the deployed commit, shown in Settings.
module.exports = ({ config }) => ({ ...config, extra: { commit: process.env.VERCEL_GIT_COMMIT_SHA ?? '' } });
