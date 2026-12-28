import {Fragment} from 'react';
import {authorChannels, authorProjects} from './author-projects.ts';
import {Page, PageHeader} from '../../components/Page';
import {ProjectCards} from '../../components/ProjectCards.ts';
import {messages} from '../../locales/index.ts';
import './projects-page.css';

const groups = [
    {title: messages.projects.games, projects: authorProjects.filter(project => project.group === 'games')},
    {title: messages.projects.tools, projects: authorProjects.filter(project => project.group === 'tools')},
    {
        title: messages.projects.inDevelopment,
        projects: authorProjects.filter(project => project.status === 'in-development'),
    },
];

export function ProjectsPage() {
    return (
        <Page crumbs={[{label: messages.projects.title}]}>
            <PageHeader title={messages.projects.title} description={messages.projects.description} />
            <h2>{messages.projects.channels}</h2>
            <ul className="card-grid">
                {authorChannels.map(({title, about, href}) => (
                    <li key={href} className="card">
                        <h3>
                            <a href={href} rel="noreferrer">
                                {title}
                            </a>
                        </h3>
                        <p>{messages.projects.channelAbout[about]}</p>
                    </li>
                ))}
            </ul>
            {groups.map(({title, projects}) => (
                <Fragment key={title}>
                    <h2>{title}</h2>
                    <ProjectCards projects={projects} />
                </Fragment>
            ))}
        </Page>
    );
}
