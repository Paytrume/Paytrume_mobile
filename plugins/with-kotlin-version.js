const { withProjectBuildGradle, withGradleProperties } = require('expo/config-plugins');

const KOTLIN_VERSION = '2.2.20';

// Force the Kotlin Gradle plugin to 2.2.20 at the ROOT buildscript level,
// which is where the compiler classpath is actually resolved. The
// expo-build-properties kotlinVersion only sets an ext property that the
// React Native gradle plugin overrides with its own pinned 2.1.20, which
// cannot read the Kotlin 2.3.x metadata shipped in Stripe Terminal SDK 6.0.0.
function setRootKotlinVersion(config) {
  return withProjectBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    contents = contents.replace(
      /kotlinVersion\s*=\s*['"][^'"]+['"]/,
      `kotlinVersion = '${KOTLIN_VERSION}'`
    );
    contents = contents.replace(
      /classpath\(['"]org\.jetbrains\.kotlin:kotlin-gradle-plugin[^'"]*['"]\)/,
      `classpath('org.jetbrains.kotlin:kotlin-gradle-plugin:${KOTLIN_VERSION}')`
    );
    cfg.modResults.contents = contents;
    return cfg;
  });
}

function setGradleProperty(config) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults.filter(
      (item) => !(item.type === 'property' && item.key === 'kotlinVersion')
    );
    props.push({ type: 'property', key: 'kotlinVersion', value: KOTLIN_VERSION });
    cfg.modResults = props;
    return cfg;
  });
}

module.exports = function withKotlinVersion(config) {
  config = setGradleProperty(config);
  config = setRootKotlinVersion(config);
  return config;
};
