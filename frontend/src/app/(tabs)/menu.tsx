import { LayoutGrid } from 'lucide-react-native';

import FeatureScreen from '@/components/layout/FeatureScreen';

export default function MenuScreen() {
  return (
    <FeatureScreen
      title="Menu"
      subtitle="Your complete digital farming toolkit."
      icon={LayoutGrid}
      heading="Everything you need to grow"
      description="Access your profile, AI farming assistant, IoT monitoring, weather forecasts, crop health tools and account settings."
    />
  );
}