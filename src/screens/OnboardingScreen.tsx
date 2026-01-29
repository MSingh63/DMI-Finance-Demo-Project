import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Animated,
  FlatList
} from 'react-native';
import { Button, Text, Title, useTheme } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { Platform } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { setOnboardingComplete, setSMSEnabled } from '../store/slices/settingsSlice';

const { width, height } = Dimensions.get('window');

const slides = [
  {
    id: '1',
    title: 'Track Expenses Automatically',
    description: 'Connect your bank SMS to automatically track expenses and income',
    icon: 'robot',
    color: '#6200ee',
    image: '💰'
  },
  {
    id: '2',
    title: 'Smart Categorization',
    description: 'Expenses are automatically categorized into Food, Shopping, Transport, etc.',
    icon: 'tag-multiple',
    color: '#03dac6',
    image: '🏷️'
  },
  {
    id: '3',
    title: 'Visual Insights',
    description: 'Beautiful charts and graphs to understand your spending patterns',
    icon: 'chart-pie',
    color: '#ff0266',
    image: '📊'
  },
  {
    id: '4',
    title: 'Secure & Private',
    description: 'All data stays on your device. No cloud storage, no data sharing.',
    icon: 'shield-lock',
    color: '#3700b3',
    image: '🔒'
  }
];

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const slidesRef = useRef<FlatList>(null);
  const theme = useTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const viewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems[0]) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const scrollTo = () => {
    if (currentIndex < slides.length - 1) {
      slidesRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      handleGetStarted();
    }
  };

  const requestSMSPermissions = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const smsPermission = await request(PERMISSIONS.ANDROID.READ_SMS);
        console.log('SMS Permission result:', smsPermission);
        
        if (smsPermission === RESULTS.GRANTED) {
          dispatch(setSMSEnabled(true));
          return true;
        } else {
          // Even if permission is denied, allow user to continue
          dispatch(setSMSEnabled(false));
          return true;
        }
      } catch (error) {
        console.error('Error requesting SMS permission:', error);
        dispatch(setSMSEnabled(false));
        return true; // Allow to continue anyway
      }
    }
    // For iOS, SMS reading is not available
    dispatch(setSMSEnabled(false));
    return true;
  };

  const handleGetStarted = async () => {
    try {
      // Request SMS permissions
      await requestSMSPermissions();
      
      // Mark onboarding as complete
      await AsyncStorage.setItem('hasLaunched', 'true');
      dispatch(setOnboardingComplete(true));
      
      // Navigate to main app
      navigation.reset({
        index: 0,
        routes: [{ name: 'App' }]
      });
    } catch (error) {
      console.error('Error completing onboarding:', error);
    }
  };

  const Slide = ({ item }: { item: typeof slides[0] }) => {
    return (
      <View style={styles.slide}>
        <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
          <Text style={styles.emoji}>{item.image}</Text>
          <Icon name={item.icon} size={60} color={item.color} style={styles.icon} />
        </View>
        <Title style={styles.title}>{item.title}</Title>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    );
  };

  const Paginator = () => {
    return (
      <View style={styles.pagination}>
        {slides.map((_, i) => {
          const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
          
          const dotWidth = scrollX.interpolate({
            inputRange,
            outputRange: [8, 20, 8],
            extrapolate: 'clamp'
          });

          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp'
          });

          return (
            <Animated.View
              key={i}
              style={[
                styles.paginationDot,
                {
                  width: dotWidth,
                  opacity
                }
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <View style={styles.skipContainer}>
        <Button
          onPress={handleGetStarted}
          labelStyle={styles.skipButton}
          compact
        >
          Skip
        </Button>
      </View>

      <View style={styles.sliderContainer}>
        <FlatList
          data={slides}
          renderItem={({ item }) => <Slide item={item} />}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          bounces={false}
          keyExtractor={(item) => item.id}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={32}
          onViewableItemsChanged={viewableItemsChanged}
          viewabilityConfig={viewConfig}
          ref={slidesRef}
        />
      </View>

      <View style={styles.footer}>
        <Paginator />
        
        <Button
          mode="contained"
          onPress={scrollTo}
          style={styles.nextButton}
          labelStyle={styles.nextButtonLabel}
          icon={currentIndex === slides.length - 1 ? "check" : "arrow-right"}
          contentStyle={styles.nextButtonContent}
        >
          {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  skipContainer: {
    padding: 20,
    alignItems: 'flex-end'
  },
  skipButton: {
    color: '#666',
    fontSize: 16
  },
  sliderContainer: {
    flex: 1
  },
  slide: {
    width,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40
  },
  iconContainer: {
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    position: 'relative'
  },
  emoji: {
    fontSize: 80,
    position: 'absolute'
  },
  icon: {
    marginTop: 20
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    color: '#333',
    lineHeight: 34
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    lineHeight: 24,
    paddingHorizontal: 20
  },
  footer: {
    padding: 40,
    paddingBottom: 60
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30
  },
  paginationDot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6200ee',
    marginHorizontal: 5
  },
  nextButton: {
    backgroundColor: '#6200ee',
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 2
  },
  nextButtonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  nextButtonContent: {
    flexDirection: 'row-reverse',
    paddingHorizontal: 20
  }
});