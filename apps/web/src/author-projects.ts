import catalog from './author-projects.json' with {type: 'json'};

export interface AuthorProject {
    id: string;
    title: string;
    status: 'in-development' | 'released';
    /** Optional fields stay empty until the author confirms them: nothing is made up. */
    description?: string;
    platforms?: string[];
    href?: string;
    /** Only a real screenshot of the project, placed in public/. */
    image?: {src: string; alt: string};
}

export const authorProjects = catalog as readonly AuthorProject[];
