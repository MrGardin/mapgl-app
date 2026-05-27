import { useEffect } from 'react';
import { load } from '@2gis/mapgl';
import { useMapglContext } from './MapglContext';
import { Clusterer } from '@2gis/mapgl-clusterer';
import { RulerControl } from '@2gis/mapgl-ruler';
import { Directions } from '@2gis/mapgl-directions';
import { useControlRotateClockwise } from './useControlRotateClockwise';
import { ControlRotateCounterclockwise } from './ControlRotateConterclockwise';
import { MapWrapper } from './MapWrapper';

// Импорты для GeoJSON
import { FeatureCollection, Geometry, GeoJsonProperties } from 'geojson';
import geoData from './data/data.json';

// 🆕 Центр между всеми точками ДТП (Нижний + область)
export const MAP_CENTER = [44.3, 56.25];

export default function Mapgl() {
    const { setMapglContext } = useMapglContext();

    useEffect(() => {
        let map: mapgl.Map | undefined = undefined;
        let directions: Directions | undefined = undefined;
        let clusterer: Clusterer | undefined = undefined;

        load().then((mapgl) => {
            map = new mapgl.Map('map-container', {
                center: MAP_CENTER,
                zoom: 9, // 🆕 был 13 — стал 9, чтобы видеть всю область
                key: 'fcd73041-8659-4b21-a11c-7b3fb6b1cec6',
                style: '352e0a87-f869-48c5-967f-d6c0612bc5b9',
            });

            map.on('click', (e) => console.log(e));

            /**
             * Ruler plugin
             */
            const rulerControl = new RulerControl(map, { position: 'centerRight' });

            /**
             * Clusterer plugin
             */
            clusterer = new Clusterer(map, {
                radius: 60,
            });

            const markers = [
                { coordinates: [55.27887, 25.21001] },
                { coordinates: [55.30771, 25.20314] },
                { coordinates: [55.35266, 25.24382] },
            ];
            clusterer.load(markers);

            /**
             * Directions plugin
             */
            directions = new Directions(map, {
                directionsApiKey: 'rujany4131',
            });

            directions.carRoute({
                points: [
                    [55.28273111108218, 25.234131928828333],
                    [55.35242563034581, 25.23925607042088],
                ],
            });

            /**
             * GeoJSON — ДТП Нижегородской области
             */
            const data: FeatureCollection<Geometry, GeoJsonProperties> =
                geoData as FeatureCollection<Geometry, GeoJsonProperties>;

            // Источник данных
            new mapgl.GeoJsonSource(map, {
                data,
                attributes: {
                    visible: true,
                },
            });

            // Слой с точками ДТП
            const dtpLayer = {
                id: 'dtp-data-layer',
                filter: [
                    'all',
                    [
                        'match',
                        ['sourceAttr', 'visible'],
                        [true],
                        true,
                        false,
                    ],
                ],
                type: 'point',
                style: {
                    iconImage: 'dtp-icon',
                    iconWidth: 20,
                    textField: ['get', 'category'],
                    textFont: ['Noto_Sans'],
                    textColor: '#0098ea',
                    textHaloColor: '#fff',
                    textHaloWidth: 1,
                    iconPriority: 100,
                    textPriority: 100,
                },
            };

            // Тепловой слой
            const heatmapLayer = {
                id: 'dtp-heatmap-layer',
                filter: [
                    'match',
                    ['sourceAttr', 'visible'],
                    [true],
                    true,
                    false,
                ],
                type: 'heatmap',
                style: {
                    color: [
                        'interpolate',
                        ['linear'],
                        ['heatmap-density'],
                        0, 'rgba(0, 0, 0, 0)',
                        0.2, 'rgba(172, 32, 135, 1)',
                        0.4, 'rgba(255, 154, 0, 1)',
                        0.6, 'rgba(255, 252, 0, 1)',
                        0.8, 'rgba(255, 255, 63, 1)',
                        1, 'rgba(255, 255, 255, 1)',
                    ],
                    radius: 20,
                    intensity: 0.8,
                    opacity: 0.8,
                    downscale: 1,
                },
            };

            map.on('styleload', () => {
                map?.addLayer(dtpLayer as any);
                map?.addLayer(heatmapLayer as any);
            });

            setMapglContext({
                mapglInstance: map,
                rulerControl,
                mapgl,
            });
        });

        // Destroy the map, if Map component is going to be unmounted
        return () => {
            directions && directions.clear();
            clusterer && clusterer.destroy();
            map && map.destroy();
            setMapglContext({ mapglInstance: undefined, mapgl: undefined });
        };
    }, [setMapglContext]);

    useControlRotateClockwise();

    return (
        <>
            <MapWrapper />
            <ControlRotateCounterclockwise />
        </>
    );
}