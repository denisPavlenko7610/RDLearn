import {authorProjects} from './author-projects.ts';
import {Page, PageHeader} from '../../components/Page';
import {ProjectCards} from '../../components/ProjectCards.ts';
import {messages} from '../../locales/index.ts';
import './projects-page.css';

export function ProjectsPage() {
    return (
        <Page crumbs={[{label: messages.projects.title}]}>
            <PageHeader title={messages.projects.title} description={messages.projects.description} />
            <ProjectCards projects={authorProjects} />
        </Page>
    );
}
