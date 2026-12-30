class Twitter {
    constructor() {
        this.tweets = [];
        this.following = new Map();
    }

    postTweet(userId, tweetId) { this.tweets.push([userId, tweetId]); }

    getNewsFeed(userId) {
        const feed = [];
        for (let i = this.tweets.length - 1; i >= 0 && feed.length < 10; i--) {
            const [author, tweet] = this.tweets[i];
            if (author === userId || this.following.get(userId)?.has(author)) feed.push(tweet);
        }
        return feed;
    }

    follow(followerId, followeeId) {
        if (!this.following.has(followerId)) this.following.set(followerId, new Set());
        this.following.get(followerId).add(followeeId);
    }

    unfollow(followerId, followeeId) { this.following.get(followerId)?.delete(followeeId); }
}
