import { Store } from 'lucide-react-native';

import FeatureScreen from '@/components/layout/FeatureScreen';

export default function MarketplaceScreen() {
  return (
    <FeatureScreen
      title="Marketplace"
      subtitle="Discover agricultural products and opportunities."
      icon={Store}
      heading="Grow your business"
      description="Discover seeds, fertilizers, farming equipment and fresh agricultural products. Connect directly with farmers and suppliers."
    />
  );
}