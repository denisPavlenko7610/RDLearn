import catalog from './author-projects.json' with {type: 'json'};

export interface AuthorProject {
    id: string;
    title: string;
    status: 'in-development' | 'released';
    /** Section of a released project; unfinished ones are listed together. */
    group?: 'games' | 'tools';
    /** Optional fields stay empty until the author confirms them: nothing is made up. */
    description?: string;
    platforms?: string[];
    links?: {label: string; href: string}[];
    /** Only a real screenshot of the project, placed in public/. */
    image?: {src: string; alt: string};
}

export const authorProjects = catalog as readonly AuthorProject[];

export const authorChannels = [
    {
        title: 'RDragon',
        about: 'teaching',
        href: 'https://www.youtube.com/@rdragon587',
    },
    {title: 'RDMusic76', about: 'music', href: 'https://www.youtube.com/@RDMusic76-t9u'},
] as const;
