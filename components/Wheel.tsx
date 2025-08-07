import React, { useState, useEffect, useRef } from 'react';
import { GameEvent, AppStatus } from '../types';
import { 
    Trophy, 
    XCircle, 
    Bomb, 
    Sparkles, 
    Gift, 
    ArrowUpCircle,
    ArrowUp,
    Skull,
    RefreshCw
} from 'lucide-react';

interface WheelProps {
    status: AppStatus;
    event: GameEvent | null;
    onAnimationEnd: () => void;
}

const segmentData = [
    { id: 'win_x2', label: 'x2 Win', color: 'hsl(140 60% 45%)', Icon: ArrowUpCircle },
    { id: 'loss', label: 'Loss', color: 'hsl(0 65% 50%)', Icon: XCircle },
    { id: 'win_flat_small', label: '+250', color: 'hsl(120 50% 55%)', Icon: Gift },
    { id: 'special', label: 'Special', color: 'hsl(260 70% 60%)', Icon: Sparkles },
    { id: 'win_x1_5', label: 'x1.5 Win', color: 'hsl(140 50% 45%)', Icon: ArrowUp },
    { id: 'disaster_percent', label: '-50%', color: 'hsl(30 80% 55%)', Icon: Skull },
    { id: 'jackpot', label: 'Jackpot', color: 'hsl(50 90% 55%)', Icon: Trophy },
    { id: 'loss', label: 'Loss', color: 'hsl(0 65% 50%)', Icon: XCircle },
    { id: 'win_breakeven', label: 'Bet Back', color: 'hsl(200 50% 60%)', Icon: RefreshCw },
    { id: 'win_x2', label: 'x2 Win', color: 'hsl(140 60% 45%)', Icon: ArrowUpCircle },
    { id: 'disaster_flat', label: '-1k', color: 'hsl(30 90% 45%)', Icon: Bomb },
    { id: 'loss', label: 'Loss', color: 'hsl(0 65% 50%)', Icon: XCircle },
];

const segmentAngle = 360 / segmentData.length;

const getArcPath = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
    const start = {
        x: x + radius * Math.cos(startAngle * Math.PI / 180),
        y: y + radius * Math.sin(startAngle * Math.PI / 180)
    };
    const end = {
        x: x + radius * Math.cos(endAngle * Math.PI / 180),
        y: y + radius * Math.sin(endAngle * Math.PI / 180)
    };
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y} L ${x} ${y} Z`;
};


const getSegmentIdFromEvent = (event: GameEvent): string => {
    return event.wheelSegmentId || 'loss';
}


const Wheel: React.FC<WheelProps> = ({ status, event, onAnimationEnd }) => {
    const [rotation, setRotation] = useState(0);
    const lastEventIdRef = useRef<number | undefined>(undefined);

    useEffect(() => {
        // Only trigger animation if there's a new event.
        if (event && event.id !== lastEventIdRef.current) {
            lastEventIdRef.current = event.id;

            const targetSegmentId = getSegmentIdFromEvent(event);
            
            const possibleIndices = segmentData
                .map((s, i) => s.id === targetSegmentId ? i : -1)
                .filter(i => i !== -1);
            
            if (possibleIndices.length === 0) {
                console.warn(`No wheel segment found for ID: ${targetSegmentId}`);
                return;
            }

            const targetIndex = possibleIndices[0];

            // The final rotation is calculated to land the center of the target segment
            // directly under the top pointer.
            // 1. Calculate the center angle of the target segment (e.g., segment 0 is 15deg, segment 1 is 45deg).
            // Fine-tune offset to make the wheel land perfectly under the triangle pointer
// If the pointer appears slightly off, adjust this value (in degrees) as needed
// To center the icon perfectly under the pointer, nudge by -segmentAngle/2
enum AlignmentMode { Center = 'center', Icon = 'icon' }
const pointerAlignmentMode = AlignmentMode.Icon;
const pointerFineTuneOffset = pointerAlignmentMode === AlignmentMode.Icon ? -segmentAngle / 2 : 0;
const angleToTargetCenter = (targetIndex * segmentAngle) + (segmentAngle / 2) - 90 + pointerFineTuneOffset;

// The wheel needs to rotate backward by this amount to align the segment center with the pointer
const rotationToAlign = -angleToTargetCenter;

            // 3. Add multiple full rotations for a satisfying spin animation.
            // We use the previous rotation to ensure the wheel always spins forward.
            const currentRevolution = Math.floor(rotation / 360);
            const newRotation = (currentRevolution + 5) * 360 + rotationToAlign;
            
            setRotation(newRotation);
        }
    }, [event]);
    
    const handleTransitionEnd = () => {
        if (status === AppStatus.ANIMATING) {
            onAnimationEnd();
        }
    };

    return (
        <div className="relative w-80 h-80 mx-auto my-4 md:my-8 flex items-center justify-center">
            {/* Pointer */}
            <div className="absolute top-[-4px] left-1/2 -translate-x-1/2 z-10 drop-shadow-lg">
                <div style={{
                    width: 0,
                    height: 0,
                    borderLeft: '15px solid transparent',
                    borderRight: '15px solid transparent',
                    borderTop: '25px solid hsl(200, 100%, 70%)',
                }}></div>
            </div>
             {/* Center circle */}
            <div className="absolute w-12 h-12 bg-slate-700 rounded-full z-10 border-4 border-slate-500 shadow-inner"></div>


            {/* Wheel container */}
            <div
                className={`w-full h-full rounded-full transition-transform duration-[3000ms] ease-out-quint ${status === AppStatus.LOADING ? 'animate-spin-fast' : ''}`}
                style={{ transform: `rotate(${rotation}deg)` }}
                role="img"
                aria-label="A spinning prize wheel"
                onTransitionEnd={handleTransitionEnd}
            >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                    <defs>
                        <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#000" floodOpacity="0.5" />
                        </filter>
                    </defs>
                    <g transform="translate(100, 100)" filter="url(#shadow)">
                        {segmentData.map((segment, index) => {
                            const startAngle = index * segmentAngle - 90 - (segmentAngle / 2);
                            const endAngle = startAngle + segmentAngle;
                            
                            const iconAngleDegrees = startAngle + segmentAngle / 2;
                            const iconRadius = 65;
                            const iconAngleRadians = iconAngleDegrees * Math.PI / 180;
                            const iconX = iconRadius * Math.cos(iconAngleRadians);
                            const iconY = iconRadius * Math.sin(iconAngleRadians);
                            const iconRotation = iconAngleDegrees + 90;

                            return (
                                <g key={index}>
                                    <path d={getArcPath(0, 0, 100, startAngle, endAngle)} fill={segment.color} stroke="hsl(240, 10%, 20%)" strokeWidth="2" />
                                    <g transform={`translate(${iconX}, ${iconY}) rotate(${iconRotation})`}>
                                        <segment.Icon
                                            className="text-white drop-shadow-lg"
                                            size={24}
                                            strokeWidth={2.5}
                                            x={-12}
                                            y={-12}
                                        />
                                    </g>
                                </g>
                            );
                        })}
                    </g>
                </svg>
            </div>
        </div>
    );
};

export default Wheel;