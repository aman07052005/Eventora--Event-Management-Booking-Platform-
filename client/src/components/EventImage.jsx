import React, { useEffect, useState } from 'react';
import { FALLBACK_EVENT_IMAGE, resolveEventImage } from '../utils/eventImage';

const EventImage = ({
    src,
    alt = '',
    className = 'h-full w-full object-cover',
    containerClassName = 'relative block h-full w-full',
    fallbackLabel = 'Event artwork unavailable',
    fallbackClassName = '',
    loading = 'lazy',
    decoding = 'async',
    fetchPriority
}) => {
    const imageSrc = resolveEventImage(src);
    const [imageState, setImageState] = useState({ source: imageSrc, state: 'loading' });
    const state = imageState.source === imageSrc ? imageState.state : 'loading';
    const displayedSrc = state === 'fallback' ? FALLBACK_EVENT_IMAGE : imageSrc;

    useEffect(() => {
        setImageState((current) => current.source === imageSrc ? current : { source: imageSrc, state: 'loading' });
    }, [imageSrc]);

    const handleLoad = () => {
        setImageState((current) => {
            const currentState = current.source === imageSrc ? current.state : 'loading';
            return currentState === 'fallback'
                ? current
                : { source: imageSrc, state: 'loaded' };
        });
    };

    const handleError = () => {
        setImageState((current) => {
            const currentState = current.source === imageSrc ? current.state : 'loading';
            if (currentState === 'loading' && imageSrc !== FALLBACK_EVENT_IMAGE) {
                return { source: imageSrc, state: 'fallback' };
            }
            return { source: imageSrc, state: 'unavailable' };
        });
    };

    return <span className={containerClassName}>
        <img
            src={displayedSrc}
            alt={alt}
            loading={loading}
            decoding={decoding}
            fetchPriority={fetchPriority}
            data-event-image
            data-image-state={state}
            className={className}
            onLoad={handleLoad}
            onError={handleError}
        />
        {state === 'unavailable' && <span
            aria-hidden="true"
            data-image-fallback="true"
            className={`absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-br from-violet-100 to-slate-200 px-4 text-center text-lg font-bold text-slate-500 ${fallbackClassName}`}
        >{fallbackLabel}</span>}
    </span>;
};

export default EventImage;
