type Twitter struct {
	tweets    [][2]int
	following map[[2]int]bool
}

func Constructor() Twitter {
	return Twitter{following: map[[2]int]bool{}}
}

func (this *Twitter) PostTweet(userId int, tweetId int) {
	this.tweets = append(this.tweets, [2]int{userId, tweetId})
}

func (this *Twitter) GetNewsFeed(userId int) []int {
	feed := []int{}
	for i := len(this.tweets) - 1; i >= 0 && len(feed) < 10; i-- {
		author := this.tweets[i][0]
		if author == userId || this.following[[2]int{userId, author}] {
			feed = append(feed, this.tweets[i][1])
		}
	}
	return feed
}

func (this *Twitter) Follow(followerId int, followeeId int) {
	this.following[[2]int{followerId, followeeId}] = true
}

func (this *Twitter) Unfollow(followerId int, followeeId int) {
	delete(this.following, [2]int{followerId, followeeId})
}
