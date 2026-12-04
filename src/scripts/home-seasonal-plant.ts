import { seasonForDate, type Season } from '../lib/seasonal-calendar';

type PlantLayout = { height: number; ratio: number; viewBox: string };

const plant = document.querySelector<SVGSVGElement>('.home-seasonal-plant');
const use = plant?.querySelector('use');

if (plant && use && plant.dataset.plantBase && plant.dataset.plantLayouts) {
  const { plantBase, plantLayouts } = plant.dataset;
  const layouts = JSON.parse(plantLayouts) as Record<Season, PlantLayout>;

  function showPlant(element: SVGSVGElement, drawing: SVGUseElement) {
    const season = seasonForDate();
    if (!season) {
      delete element.dataset.season;
      element.style.removeProperty('--plant-display');
      drawing.removeAttribute('href');
      return;
    }

    const { height, ratio, viewBox } = layouts[season];
    element.setAttribute('viewBox', viewBox);
    element.style.setProperty('--plant-height', String(height));
    element.style.setProperty('--plant-ratio', String(ratio));
    drawing.setAttribute('href', `${plantBase}${season}.svg#plant`);
    element.dataset.season = season;
    element.style.setProperty('--plant-display', 'block');
  }

  showPlant(plant, use);
  window.addEventListener('pageshow', () => showPlant(plant, use));
}
