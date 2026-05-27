import { useEffect, useState } from 'react';
import { load } from '@2gis/mapgl';
import { useMapglContext } from './MapglContext';
import { RulerControl } from '@2gis/mapgl-ruler';
import { useControlRotateClockwise } from './useControlRotateClockwise';
import { ControlRotateCounterclockwise } from './ControlRotateConterclockwise';
import { MapWrapper } from './MapWrapper';

import { FeatureCollection, Geometry, GeoJsonProperties } from 'geojson';
import geoData from './data/data.json';

import * as turf from '@turf/turf';

export const MAP_CENTER = [44.0059, 56.3269];

const POI = [
    { name: 'Нижегородский Кремль', coords: [44.0067, 56.3287] },
    { name: 'Чкаловская лестница', coords: [44.0103, 56.3286] },
    { name: 'Стрелка', coords: [43.9505, 56.3343] },
];

export default function Mapgl() {
    const { setMapglContext } = useMapglContext();
    const [mode, setMode] = useState<'points' | 'heatmap'>('heatmap');

    const [showBuffers, setShowBuffers] = useState(false);
    const [showIntersect, setShowIntersect] = useState(false);
    const [showUnion, setShowUnion] = useState(false);
    const [showCentroid, setShowCentroid] = useState(false);

    useEffect(() => {
        let map: mapgl.Map | undefined = undefined;
        const turfPolygons: any[] = [];

        load().then((mapgl) => {
            map = new mapgl.Map('map-container', {
                center: MAP_CENTER,
                zoom: 11,
                key: 'fcd73041-8659-4b21-a11c-7b3fb6b1cec6',
                style: '352e0a87-f869-48c5-967f-d6c0612bc5b9',
            });

            map.on('click', (e) => console.log(e));

            const rulerControl = new RulerControl(map, { position: 'centerRight' });

            const data: FeatureCollection<Geometry, GeoJsonProperties> =
                geoData as FeatureCollection<Geometry, GeoJsonProperties>;

            new mapgl.GeoJsonSource(map, {
                data,
                attributes: { purpose: 'points' },
            });

            new mapgl.GeoJsonSource(map, {
                data,
                attributes: { purpose: 'heatmap' },
            });

            const pointsLayer = {
                id: 'dtp-points-layer',
                filter: [
                    'all',
                    [
                        'match',
                        ['sourceAttr', 'purpose'],
                        ['points'],
                        mode === 'points',
                        false,
                    ],
                ],
                type: 'point',
                style: {
                    iconImage: 'dtp-icon',
                    iconWidth: 20,
                    textField: ['get', 'severity'],
                    textFont: ['Noto_Sans'],
                    textColor: '#d32f2f',
                    textHaloColor: '#fff',
                    textHaloWidth: 1.5,
                    textOffset: [0, 1.5],
                    iconPriority: 100,
                    textPriority: 100,
                },
            };

            const heatmapLayer = {
                id: 'dtp-heatmap-layer',
                filter: [
                    'match',
                    ['sourceAttr', 'purpose'],
                    ['heatmap'],
                    mode === 'heatmap',
                    false,
                ],
                type: 'heatmap',
                style: {
                    color: [
                        'interpolate',
                        ['linear'],
                        ['heatmap-density'],
                        0, 'rgba(0, 0, 255, 0)',
                        0.2, 'rgba(0, 255, 255, 0.6)',
                        0.4, 'rgba(0, 255, 0, 0.7)',
                        0.6, 'rgba(255, 255, 0, 0.8)',
                        0.8, 'rgba(255, 128, 0, 0.9)',
                        1, 'rgba(255, 0, 0, 1)',
                    ],
                    radius: 25,
                    intensity: 1,
                    opacity: 0.85,
                    weight: 1,
                    downscale: 1,
                },
            };

            map.on('styleload', () => {
                map?.addLayer(pointsLayer as any);
                map?.addLayer(heatmapLayer as any);
            });

            const turfPoints = POI.map((p) => turf.point(p.coords));

            const buffers = turfPoints.map((pt) => turf.buffer(pt, 1, { units: 'kilometers' }));

            const showAnyTurf = showBuffers || showIntersect || showUnion || showCentroid;
            if (showAnyTurf) {
                POI.forEach((p) => {
                    const marker = new mapgl.Marker(map!, {
                        coordinates: p.coords,
                        label: {
                            text: p.name,
                            offset: [0, -40],
                            relativeAnchor: [0.5, 0],
                            fontSize: 13,
                            color: '#1976d2',
                            haloColor: '#fff',
                            haloRadius: 2,
                        },
                    });
                    turfPolygons.push(marker);
                });
            }

            if (showBuffers) {
                buffers.forEach((buf) => {
                    if (!buf) return;
                    const coords = (buf.geometry as any).coordinates;
                    const poly = new mapgl.Polygon(map!, {
                        coordinates: coords,
                        color: 'rgba(33, 150, 243, 0.25)',
                        strokeColor: '#1976d2',
                        strokeWidth: 2,
                    });
                    turfPolygons.push(poly);
                });
            }

            if (showIntersect && buffers[0] && buffers[1]) {
                const intersection = turf.intersect(
                    turf.featureCollection([buffers[0], buffers[1]]) as any
                );
                if (intersection) {
                    const coords = (intersection.geometry as any).coordinates;
                    const poly = new mapgl.Polygon(map!, {
                        coordinates: coords,
                        color: 'rgba(156, 39, 176, 0.6)',
                        strokeColor: '#6a1b9a',
                        strokeWidth: 3,
                    });
                    turfPolygons.push(poly);
                }
            }

            if (showUnion && buffers[0] && buffers[1] && buffers[2]) {
                const union = turf.union(
                    turf.featureCollection([buffers[0], buffers[1], buffers[2]]) as any
                );
                if (union) {
                    const geom = union.geometry;
                    const coords =
                        geom.type === 'Polygon'
                            ? (geom as any).coordinates
                            : (geom as any).coordinates[0];
                    const poly = new mapgl.Polygon(map!, {
                        coordinates: coords,
                        color: 'rgba(76, 175, 80, 0.3)',
                        strokeColor: '#2e7d32',
                        strokeWidth: 3,
                    });
                    turfPolygons.push(poly);
                }
            }

            if (showCentroid) {
                const fc = turf.featureCollection(turfPoints);
                const centroid = turf.centroid(fc);
                const centroidCoords = (centroid.geometry as any).coordinates;

                const marker = new mapgl.Marker(map!, {
                    coordinates: centroidCoords,
                    label: {
                        text: `Центроид [${centroidCoords[0].toFixed(4)}, ${centroidCoords[1].toFixed(4)}]`,
                        offset: [0, -40],
                        relativeAnchor: [0.5, 0],
                        fontSize: 14,
                        color: '#e65100',
                        haloColor: '#fff',
                        haloRadius: 2,
                    },
                });
                turfPolygons.push(marker);
            }

            setMapglContext({
                mapglInstance: map,
                rulerControl,
                mapgl,
            });
        });

        return () => {
            turfPolygons.forEach((obj) => obj.destroy && obj.destroy());
            map && map.destroy();
            setMapglContext({ mapglInstance: undefined, mapgl: undefined });
        };
    }, [setMapglContext, mode, showBuffers, showIntersect, showUnion, showCentroid]);

    useControlRotateClockwise();

    const panelStyle: React.CSSProperties = {
        position: 'absolute',
        background: '#fff',
        padding: '10px 14px',
        borderRadius: 8,
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
        zIndex: 1000,
        fontFamily: 'sans-serif',
        fontSize: 14,
    };

    return (
        <>
            <MapWrapper />
            <ControlRotateCounterclockwise />

            <div style={{ ...panelStyle, top: 20, left: 20 }}>
                <div style={{ fontWeight: 'bold', marginBottom: 8 }}>
                    Режим отображения ДТП:
                </div>
                <label style={{ display: 'block', marginBottom: 4, cursor: 'pointer' }}>
                    <input
                        type="radio"
                        checked={mode === 'heatmap'}
                        onChange={() => setMode('heatmap')}
                    />{' '}
                    Тепловая карта
                </label>
                <label style={{ display: 'block', cursor: 'pointer' }}>
                    <input
                        type="radio"
                        checked={mode === 'points'}
                        onChange={() => setMode('points')}
                    />{' '}
                    Точки с подписями
                </label>
            </div>

            <div style={{ ...panelStyle, top: 20, right: 20, width: 240 }}>
                <div style={{ fontWeight: 'bold', marginBottom: 8 }}>
                    Turf.js — геометрия:
                </div>
                <label style={{ display: 'block', marginBottom: 4, cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={showBuffers}
                        onChange={(e) => setShowBuffers(e.target.checked)}
                    />{' '}
                    Буферы (1 км)
                </label>
                <label style={{ display: 'block', marginBottom: 4, cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={showIntersect}
                        onChange={(e) => setShowIntersect(e.target.checked)}
                    />{' '}
                    Пересечение (1∩2)
                </label>
                <label style={{ display: 'block', marginBottom: 4, cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={showUnion}
                        onChange={(e) => setShowUnion(e.target.checked)}
                    />{' '}
                    Объединение (1∪2∪3)
                </label>
                <label style={{ display: 'block', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={showCentroid}
                        onChange={(e) => setShowCentroid(e.target.checked)}
                    />{' '}
                    Центроид
                </label>
                <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                    Точки: Кремль, Чкаловская лестница, Стрелка
                </div>
            </div>
        </>
    );
}