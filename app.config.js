// Extends app.json. Adds the Google Sign-In config plugin (used only for
// Google Calendar read access, not app sign-in) when this build has an iOS
// URL scheme for it. See docs/google-calendar.md.
module.exports = ({ config }) => {
  const iosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ...(iosUrlScheme
        ? [["@react-native-google-signin/google-signin", { iosUrlScheme }]]
        : []),
    ],
  };
};
