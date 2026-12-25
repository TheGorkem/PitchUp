jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// Reanimated jest'te yerel modül ister; testlerde animasyonsuz basit bir sahte yeter.
jest.mock('react-native-reanimated', () => {
  const { View, Text } = require('react-native');
  const chain = new Proxy({}, { get: () => () => chain });
  return {
    __esModule: true,
    default: { View, Text, createAnimatedComponent: (c) => c },
    FadeInDown: chain,
    FadeIn: chain,
    ZoomIn: chain,
    LinearTransition: chain,
    useSharedValue: (v) => ({ value: v }),
    useAnimatedStyle: (fn) => fn(),
    withSpring: (v) => v,
    withTiming: (v) => v,
    withSequence: (...v) => v[v.length - 1],
  };
});
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
