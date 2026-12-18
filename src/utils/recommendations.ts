import { FinderPreferences, Product } from '../types/elixir';
import { formatPKR, getSizePrices } from './currency';

export interface ScentRecommendation {
  product: Product;
  score: number;
  recommendedSize: '30ml' | '50ml' | '100ml';
  reasons: string[];
}

export function recommendFragrances(
  catalog: Product[],
  prefs: FinderPreferences
): ScentRecommendation[] {
  const results = catalog
    .filter((p) => p.stock > 0)
    .map((product) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Fragrance Family match (35 points)
      if (prefs.family === 'Any') {
        score += 20;
      } else if (product.family === prefs.family) {
        score += 35;
        reasons.push(`Belongs to your preferred ${prefs.family} fragrance family`);
      } else if (
        (prefs.family === 'Oud' && product.family === 'Amber') ||
        (prefs.family === 'Amber' && product.family === 'Oud') ||
        (prefs.family === 'Fresh' && product.family === 'Floral')
      ) {
        score += 15;
        reasons.push(`Complements ${prefs.family} preferences through its ${product.family} structure`);
      }

      // 2. Scent profile match (25 points)
      if (product.scentProfiles.includes(prefs.scentProfile)) {
        score += 25;
        reasons.push(`Highlights a distinct ${prefs.scentProfile.toLowerCase()} accord`);
      }

      // 3. Occasion match (15 points)
      if (product.occasion === prefs.occasion) {
        score += 15;
        reasons.push(
          prefs.occasion === 'Special'
            ? 'Formulated for memorable evening and special-occasion wear'
            : prefs.occasion === 'Everyday'
            ? 'Balanced for effortless everyday signature wear'
            : 'Versatile from daytime polish to evening depth'
        );
      } else if (product.occasion === 'Versatile') {
        score += 10;
        reasons.push('Adapts gracefully across both daytime and evening settings');
      }

      // 4. Intensity match (15 points)
      if (product.intensity === prefs.intensity) {
        score += 15;
        reasons.push(`Delivers your ideal ${prefs.intensity.toLowerCase()} sillage and presence`);
      } else if (prefs.intensity === 'Balanced') {
        score += 6;
      }

      // 5. Budget & recommended size (10 points)
      const price30 = getSizePrices(product, '30ml').discounted;
      const price50 = getSizePrices(product, '50ml').discounted;
      const price100 = getSizePrices(product, '100ml').discounted;

      let recommendedSize: '30ml' | '50ml' | '100ml' = '50ml';

      if (prefs.budget === 'under-16000') {
        if (price50 <= 16000) {
          score += 10;
          recommendedSize = '50ml';
          reasons.push(`Fits within your budget at ${formatPKR(price50)} for 50ml`);
        } else if (price30 <= 16000) {
          score += 9;
          recommendedSize = '30ml';
          reasons.push(`Available in a 30ml flacon at ${formatPKR(price30)}`);
        }
      } else if (prefs.budget === '16000-24000') {
        if (price50 >= 15000 && price50 <= 24500) {
          score += 10;
          recommendedSize = '50ml';
          reasons.push(`Ideal 50ml collector fit at ${formatPKR(price50)}`);
        } else if (price100 <= 24000) {
          score += 8;
          recommendedSize = '100ml';
          reasons.push(`Generous 100ml edition within budget at ${formatPKR(price100)}`);
        } else {
          score += 5;
          recommendedSize = '30ml';
        }
      } else {
        score += 10;
        recommendedSize = price100 >= 24000 ? '100ml' : '50ml';
        reasons.push(`Curated in full ${recommendedSize} Extrait presentation`);
      }

      if (reasons.length === 0) {
        reasons.push(`Signature ${product.family} creation featuring ${product.notes.heart.ingredients[0]}`);
      }

      return {
        product,
        score,
        recommendedSize,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating);

  return results.slice(0, 3);
}
