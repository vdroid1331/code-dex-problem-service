const { fetchProgress } = require('../apis/submissionApi');
const { DiscussionRepository, LearnProgressRepository, ProblemRepository, ProjectProgressRepository, WorkspaceRepository } = require('../repositories');
const { ProblemService, ProjectService } = require('../services');
const { readLearnFiles } = require('../utils/learnFiles');

const files = readLearnFiles();

/** Roadmaps, posts and the pages of projects all need it. */
function createProjectService() {
    const problemRepository = new ProblemRepository();
    return new ProjectService({
        articles: files.articles, projects: files.projects, problemRepository,
        problemService: new ProblemService(problemRepository, fetchProgress),
        learnProgressRepository: new LearnProgressRepository(),
        projectProgressRepository: new ProjectProgressRepository(),
        discussionRepository: new DiscussionRepository(),
        workspaceRepository: new WorkspaceRepository()
    });
}

module.exports = { createProjectService, files };
