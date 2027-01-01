module.exports = {
    Comment: require('./comment.model'),
    DailyProblem: require('./dailyProblem.model'),
    Embedding: require('./embedding.model'),
    LearnProgress: require('./learnProgress.model'),
    MyProblem: require('./myProblem.model'),
    Post: require('./post.model'),
    Problem: require('./problem.model'),
    ProblemList: require('./problemList.model'),
    ProblemVersion: require('./problemVersion.model'),
    ProjectProgress: require('./projectProgress.model'),
    ReportCase: require('./reportCase.model'),
    TestSet: require('./testSet.model'),
    Vote: require('./vote.model'),
    Warning: require('./warning.model'),
    ...require('./workspace.model')
};
