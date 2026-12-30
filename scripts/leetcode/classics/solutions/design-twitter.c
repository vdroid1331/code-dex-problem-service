typedef struct {
    int size;
    int authors[30000], tweets[30000];
    bool follows[501][501];
} Twitter;

Twitter* twitterCreate(void) { return calloc(1, sizeof(Twitter)); }

void twitterPostTweet(Twitter* obj, int userId, int tweetId) {
    obj->authors[obj->size] = userId;
    obj->tweets[obj->size++] = tweetId;
}

int* twitterGetNewsFeed(Twitter* obj, int userId, int* returnSize) {
    int* feed = malloc(10 * sizeof(int));
    *returnSize = 0;
    for (int i = obj->size - 1; i >= 0 && *returnSize < 10; i--) {
        if (obj->authors[i] == userId || obj->follows[userId][obj->authors[i]]) feed[(*returnSize)++] = obj->tweets[i];
    }
    return feed;
}

void twitterFollow(Twitter* obj, int followerId, int followeeId) { obj->follows[followerId][followeeId] = true; }
void twitterUnfollow(Twitter* obj, int followerId, int followeeId) { obj->follows[followerId][followeeId] = false; }
void twitterFree(Twitter* obj) { free(obj); }
