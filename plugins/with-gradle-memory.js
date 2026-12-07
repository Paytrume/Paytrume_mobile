const { withGradleProperties } = require('expo/config-plugins');

// Raise Gradle's JVM memory for the Android build. The default Expo
// gradle.properties ships org.gradle.jvmargs=-Xmx2048m with a 512 MiB
// metaspace cap, and the release build ran out of heap ("Java heap space")
// in :stripe_stripe-terminal-react-native:mergeReleaseResources after ~993
// tasks. The Android project is generated fresh by Expo prebuild on every
// CI run, so this must be set through a config plugin to survive.
const JVM_ARGS = '-Xmx6144m -XX:MaxMetaspaceSize=1024m';

function setGradleJvmArgs(config) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults.filter(
      (item) => !(item.type === 'property' && item.key === 'org.gradle.jvmargs')
    );
    props.push({ type: 'property', key: 'org.gradle.jvmargs', value: JVM_ARGS });
    cfg.modResults = props;
    return cfg;
  });
}

module.exports = function withGradleMemory(config) {
  return setGradleJvmArgs(config);
};
