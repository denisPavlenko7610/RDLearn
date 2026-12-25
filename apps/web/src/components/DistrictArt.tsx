import type {ReactNode} from 'react';

/** `lit` parts glow once the district works, see course-page.css. */
const districts: Record<string, ReactNode> = {
    // Terminal
    awakening: (
        <>
            <path className="district-body" d="M22 18h76v44H22z" />
            <path className="lit" d="M28 24h64v32H28z" />
            <path className="district-ink" d="m35 33 7 6-7 6m12 1h14" />
            <path className="district-body" d="M52 62h16v8H52zM40 70h40v6H40z" />
        </>
    ),
    // Gates and the antenna
    control: (
        <>
            <path className="district-body" d="M16 40h52v36H16z" />
            <path className="lit" d="M24 48h16v28H24zM44 48h16v28H44z" />
            <path className="district-line" d="M88 76V40m-10 36 10-22 10 22" />
            <path className="district-body" d="M72 22a18 18 0 0 0 30 18z" />
            <path className="district-line" d="m88 30 10-10" />
            <circle className="lit" cx="100" cy="18" r="4" />
        </>
    ),
    // Storehouse
    data: (
        <>
            <path className="district-body" d="M14 36 60 14l46 22v40H14z" />
            <path className="lit" d="M26 44h20v14H26zM50 44h20v14H50zM74 44h20v14H74z" />
            <path className="district-line" d="M26 60h68M26 76V62m24 14V62m20 14V62m24 14V62" />
        </>
    ),
    // Hangar
    objects: (
        <>
            <path className="district-body" d="M14 76V48a46 34 0 0 1 92 0v28z" />
            <path className="lit" d="M30 76V52a30 22 0 0 1 60 0v24z" />
            <path className="district-body" d="M48 52h24v18H48zM56 44h8v8h-8z" />
            <path className="district-ink" d="M54 60h.1M66 60h.1M50 76v-6m20 6v-6" />
        </>
    ),
    // Control desk above the city
    recovery: (
        <>
            <path className="district-body" d="M12 44h14V26h14v18h12V16h16v28h12V30h14v14h14v8H12z" />
            <path className="lit" d="M31 31h5v5h-5zM57 22h6v6h-6zM57 32h6v6h-6zM84 35h5v5h-5z" />
            <path className="district-body" d="M20 58h80l8 18H12z" />
            <path className="lit" d="M32 63h16v6H32zM54 63h12v6H54zM72 63h16v6H72z" />
        </>
    ),
};

/** Decorative: the state of the district is also said in text. */
export function DistrictArt({id}: {id: string}) {
    // Only the districts of the basic course are drawn.
    if (!(id in districts)) return null;
    return (
        <svg className="district-art" viewBox="0 0 120 84" aria-hidden="true" focusable="false">
            <path className="district-ground" d="M4 76h112" />
            {districts[id]}
        </svg>
    );
}
