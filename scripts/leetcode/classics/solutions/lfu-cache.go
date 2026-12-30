type entry struct{ value, count, used int }

type LFUCache struct {
	capacity, time int
	entries        map[int]*entry
}

func Constructor(capacity int) LFUCache {
	return LFUCache{capacity: capacity, entries: map[int]*entry{}}
}

func (this *LFUCache) Get(key int) int {
	found, ok := this.entries[key]
	if !ok {
		return -1
	}
	this.time++
	found.count++
	found.used = this.time
	return found.value
}

func (this *LFUCache) Put(key int, value int) {
	if this.Get(key) != -1 {
		this.entries[key].value = value
		return
	}
	if len(this.entries) == this.capacity {
		least := -1
		for other, item := range this.entries {
			if least == -1 || item.count < this.entries[least].count || (item.count == this.entries[least].count && item.used < this.entries[least].used) {
				least = other
			}
		}
		delete(this.entries, least)
	}
	this.time++
	this.entries[key] = &entry{value, 1, this.time}
}
