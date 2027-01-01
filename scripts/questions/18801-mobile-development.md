# Gone After Five Minutes
easy | Mobile Development, Life Cycle
Somebody fills in a long form, answers a call, and comes back after an hour. The form is empty. The app has no crash in its reports. What happened?
+ The system ended the app to free memory
- The system turned the screen while they talked
- The server has closed the connection in between
- The call has deleted the cache of the app
> Apps in the background are ended without a warning when memory is needed. This is normal, so what somebody has typed has to be saved when the app goes to the background, and restored when it comes back.

# Where Does the Draft Belong?
medium | Mobile Development, Life Cycle
A user types a message. It should survive if the phone is turned, if the system ends the app, and if the battery runs out. Where do you keep it?
+ In the local database, saved while typing
- In the view model that belongs to the screen
- In a variable of the class for the whole app
- In the saved state that the system keeps
> A view model survives turning, and the saved state also the end of the process. An empty battery survives only what is on the disk. Save it after each short pause, not with each letter.

# Too Heavy for the Main Thread
easy | Mobile Development, Performance
Which of these must not happen on the main thread?
+ Reading a file with 20,000 contacts
- Changing the text of a label
- Reacting to a tap on a button
- Starting an animation of a card
> The main thread draws the screen and takes the taps. If it is busy for more than some milliseconds, pictures are missed, and after some seconds, the system offers to close the app. Changing what is on the screen, on the other hand, may *only* happen there.

# The App Is Not Responding
medium | Mobile Development, Performance
On Android, users get the message "App isn't responding". Which cause fits best?
+ The main thread waits for a lock that a slow thread holds
- The app uses more memory than the system allows it to
- A background thread has thrown an error nobody has caught
- The server answers each request with an error after 2 ms
> This message (an ANR) comes when the main thread can't take a tap for 5 seconds: because of slow work, or because it waits for another thread. Too much memory and an uncaught error end the app instead.

# The List Stutters
medium | Mobile Development, Performance
A list of photos stutters while scrolling. What do you do first?
+ Record a trace on a slow phone with a release build
- Load all photos into memory when the app starts
- Put each row into its own thread to draw it there
- Show fewer photos on each page that is loaded
> Measure first. Debug builds are much slower, so they show problems that aren't there. The trace tells whether it's decoding pictures, measuring nested layouts, or something that nobody has thought of.

# A Photo of Two Megabytes
medium | Mobile Development, Memory
A JPEG file has 2 MB and 4,000 × 3,000 pixels. About how much memory does it need on the screen, with 4 bytes per pixel?
= 48 MB
> 4,000 × 3,000 × 4 = 48 million bytes. The file is compressed, and the picture in memory isn't. So load it in the size in which it is shown: for a preview with 400 × 300 pixels, half a megabyte is enough.

# The Row Shows the Wrong Face
medium | Mobile Development, Lists
While scrolling fast, rows show the picture of another person for a moment. Why?
+ A late answer fills a row that is in use again
- Two people have uploaded exactly the same picture
- The pictures come from the cache instead of the net
- The list has more rows than fit on the screen
> Rows are used again. The download for the old person ends when the row already shows somebody else. So check when the picture arrives whether the row still wants it, or stop the old download. Image libraries do this.

# Everything Flickers
medium | Mobile Development, Lists
One message in a list of 200 changes, and the whole list flickers and jumps to the top. What is the best repair?
+ Calculate what has changed, by a stable id of each row
- Turn off all animations of the list, so nobody sees it
- Remember the scroll position, and jump back to it after
- Update the list only when the user doesn't touch it
> With a diff (`DiffUtil`, a diffable data source, or `key` in Compose, Flutter and React Native), only the changed row is drawn again. This needs an id that stays the same. The position in the list isn't one.

# Load More, but When?
easy | Mobile Development, Lists
When should a list with an endless end load its next page?
+ Some rows before the last one is reached
- When the user has reached the very last row
- As soon as the page before it has arrived
- When the user taps on a button at the end
> With a distance of some rows, the next page is there before somebody waits for it. Loading right after the page before would load everything, although nobody scrolls that far.

# The Same Post Twice
medium | Mobile Development, Lists
A feed is loaded with `page=2&size=20`. Meanwhile, somebody has written a new post. What does the user see?
+ The last post of page 1 again, as the first of page 2
- The new post, at the place where page 2 begins
- An error, since the number of posts has changed
- Nothing special, as the pages are made at the start
> The new one pushes all others down by one place. With a cursor ("20 posts older than this one"), this doesn't happen. In addition, apps remove doubles by their id.

# Offline First
easy | Mobile Development, Offline
What does *offline first* mean for the screens of an app?
+ They read only from the local database
- They show a large hint without a connection
- They ask the server, and the cache if that fails
- They can only be used without a connection
> The network writes into the database, and the screen watches the database. Then it makes no difference to the screen whether there is a connection, and there's one way for data instead of two.

# Is There a Connection?
medium | Mobile Development, Offline
Before each request, an app asks the system whether there is a network, and sends it only then. What is wrong with this?
+ There can be a network, but no way to the server
- The question takes longer than the request itself
- The system only answers this question when charging
- The app needs the user's permission for each answer
> In a hotel's Wi-Fi with a login page, the phone is connected, and nothing works. So just try it, and handle the failure. What the system says is good for a hint, or for trying again when the connection is back.

# Sent Twice From the Tunnel
hard | Mobile Development, Offline
An app sends an order, the tunnel comes, and there is no answer. The app tries again later, and the customer gets two. What prevents it?
+ The app gives each order an id before it's sent
- The app waits longer for the answer of the server
- The app only tries again if there is good Wi-Fi
- The app asks the customer whether to send it again
> The app can't know whether the first one arrived. If it sends the same id again, the server recognizes the order, and gives the same answer as before. The id has to be made once and saved with the order, not anew for each try.

# Two Devices, One Field
medium | Mobile Development, Offline
A note is changed on a phone and on a tablet, both offline. "The last change wins", by the clock of the devices. What can go wrong?
+ A device with a wrong clock always wins or loses
- The server doesn't accept changes from two devices
- Both devices show an error, and nothing is saved
- The note is saved twice, with two different ids
> Clocks of devices differ, and people change them. In addition, a whole text disappears without anybody noticing. Versions from the server say who has changed something at the same time. Then you can merge it field by field, or ask.

# Every Fifteen Minutes
medium | Mobile Development, Background Work
An app wants to look for new data exactly every 15 minutes, also if it's closed. What do the systems say?
+ They decide themselves when it runs, or if at all
- They allow it if the app asks the user for this
- They allow it on Wi-Fi, and never with mobile data
- They run it on time, but only for ten seconds
> Android (`WorkManager`) and iOS (`BGTaskScheduler`) collect such work to save battery, and run it when it suits them. For something urgent, the server should send a push message.

# Upload the Holiday Photos
medium | Mobile Development, Background Work
500 photos should be uploaded, also if the user closes the app. What fits best on Android?
+ `WorkManager`, with the condition that there is Wi-Fi
- A coroutine that is started in the scope of the screen
- A thread that is started when the app is opened
- An alarm that wakes the phone up every minute
> `WorkManager` keeps the work in a database, so it goes on after a restart of the phone. What is started by the screen ends with it. On iOS, this is an upload in a `URLSession` for the background.

# It Drains the Battery
medium | Mobile Development, Performance
Users complain that an app empties the battery. Which change probably helps the most?
+ Collect small requests, and send them together
- Use a darker color for the buttons on each screen
- Write the slowest function anew in another language
- Ask for the location more often, but for less time
> After each request, the radio stays awake for some seconds. One every 30 seconds keeps it awake almost all the time. Ten together cost about as much as one. Location with GPS is the other large consumer.

# A Push, but No Message
medium | Mobile Development, Notifications
A chat app shows new messages only through push messages, and doesn't ask the server. Why is this not enough?
+ Push messages can be late, combined, or get lost
- Push messages are only allowed for advertising
- Push messages can't be sent while the app is open
- Push messages arrive in a random language
> Nobody guarantees that they arrive: the phone was off for too long, the user has forbidden them, or several became one. So a push message is a hint to look, and what counts is what the server answers.

# What Belongs Into a Push?
medium | Mobile Development, Notifications, Security
A bank sends a push message after each payment. What should be in it?
+ "New payment", and the app loads the rest itself
- The amount and the account number, for both sides
- The password, so that the app opens more quickly
- A link that logs in whoever taps on it
> Push messages go through the servers of Google and Apple, and are shown on the locked screen. If details have to be there, encrypt them, and let the app decrypt them on the device.

# Three Times No
easy | Mobile Development, Permissions
An app asks for the camera, the contacts and the location as soon as it's opened for the first time. What happens most often?
+ Many say no, and the system doesn't ask again
- Most say yes, as they have just installed it
- The store removes the app after a few days
- The system only shows the first of the three
> Nobody knows yet what it's for. Ask when somebody taps on "Scan code", and explain it in a sentence if it isn't obvious. After one or two refusals, only the settings of the phone can change it.

# Only One Photo
easy | Mobile Development, Permissions
A user should choose a picture for their profile. Which permission does the app need on a current phone?
+ None, if it uses the photo picker of the system
- The one for all photos, but only for an hour
- The one for the camera, and the one for files
- The one for files, as pictures are files, too
> The system shows the pictures, and the app gets only the chosen one. That is less work, and nobody has to trust the app with all their photos.

# Where Does the Token Go?
medium | Mobile Development, Security
After the login, an app gets a token that is valid for months. Where does it keep it?
+ In the Keychain, or encrypted with the Keystore
- In the settings of the app, as a plain text
- In the code of the app, next to the address
- In a file on the memory card, under another name
> Both are made for secrets, and protected by the hardware. Settings are a readable file, which can end up in a backup. And a phone without protection, or a stolen one, gives away everything that is saved in plain text.

# The Key in the App
medium | Mobile Development, Security
An app calls a paid service for maps, and its secret key is in the code. The build makes names unreadable. Is the key safe?
+ No, whoever has the app can take the key out
- Yes, since nobody can read the names any more
- Yes, if the connection to the service is encrypted
- No, but only if the phone has a very old system
> Everything that you give to the user can be read: in the file, in memory, or on the way through a proxy. So the secret stays on your server, which calls the service. Keys that have to be in the app are restricted to your app and to few functions.

# Who Is Behind the Door?
hard | Mobile Development, Security
What does *certificate pinning* protect an app from, and what does it cost?
+ From a false certificate; a new one can lock out old apps
- From a stolen phone; the login takes some seconds longer
- From a weak password; users have to change it every month
- From a slow server; the app needs more memory for it
> The app accepts only certain keys, also if an installed certificate would vouch for others. If the server changes its key without the app knowing the next one, nobody can use the app until they update it. So always include a second key as a reserve.

# The Old Version Lives On
medium | Mobile Development, Releases
You rename a field in the API, and change the app on the same day. What happens?
+ Everybody who hasn't updated the app has a broken one
- The store gives the new version to everybody at once
- The app asks the server for the new name by itself
- Nothing, as apps only keep the names of their screens
> Some users update after weeks, and some never do. The server has to understand old versions for a long time: add the new field, and keep the old one. For the worst case, build in a way to ask for an update from the start.

# One Percent First
easy | Mobile Development, Releases
Why do you give a new version to 1% of the users first?
+ A bug hits few, and there's no way back in a store
- The store has too few servers for everybody at once
- It is cheaper, as each download costs money in a store
- Only 1% of all phones can install an app at a time
> A website is repaired in minutes. In a store, a new version has to be reviewed and then installed. So look at crashes and numbers with few users, and stop if necessary. New parts also get a switch on the server, to turn them off.

# 99.5% Without a Crash
medium | Mobile Development, Releases
An app has 2 million sessions a day, and 99.5% of them have no crash. In how many sessions a day does it crash?
= 10000 sessions
> 0.5% of 2,000,000 are 10,000 crashes. The percentage looks good, and isn't: good apps have more than 99.9%. Sort crashes by how many *users* they hit, and begin with the first.

# Test What, and Where?
medium | Mobile Development, Testing
Which distribution of tests is best for an app?
+ Many of the logic, and few that tap through screens
- Only ones that tap through screens, like a real user
- Only ones of the logic, as screens change too often
- As many tests of each kind, so that nothing is missing
> Tests of plain logic take milliseconds, and never fail by chance. For this, the logic may not be in the screen. Tests on a device are slow and sometimes fail for no reason, so keep them for the most important ways, such as login and purchase.

# One Way for Data
medium | Mobile Development, Architecture
Many apps are built so that state flows down to the screen, and events go up. What is the largest benefit?
+ There's one place that knows what the screen shows
- The app needs fewer files than in any other way
- The screen can change the database more directly
- The app no longer needs any tests of its logic
> If several places change the screen, it shows "loading" and "error" at once. With one state, such as `Loading`, `Error` or `Content`, this can't even be expressed. And you can test it: this event, then that state.

# Logic in the Screen
easy | Mobile Development, Architecture
Why should the price with its discount not be calculated in the class of the screen?
+ It couldn't be tested or used without the screen
- It would be calculated with less precision there
- The system forbids calculations in these classes
- It would be drawn before the number is there
> A screen needs a device, and is thrown away and made again all the time. In a plain class, a test checks the discount in a millisecond, and the cart and the receipt use the same rule.

# A Link Into the App
medium | Mobile Development, Navigation
A link `https://shop.test/orders/7` should open the app directly, without asking which one. What is needed?
+ A file on the website that names the app
- An entry in the store with the link in it
- A permission that the user has to confirm
- A short link, from a service for such links
> With this file (`assetlinks.json` or `apple-app-site-association`), the domain says that the app belongs to it. Otherwise, any app could claim the links of your shop. Without the app, the same link just opens the website.

# After the Payment
easy | Mobile Development, Navigation
Cart → address → payment → thank you. What should the back button do on the last screen?
+ Go to the start, as the order is done
- Go to the payment, to check it again
- Go to the address, to correct it there
- Do nothing, so that nobody makes mistakes
> Nobody wants to pay twice. So the steps of the order are removed from the stack once it's complete. Blocking the button would be annoying: people expect it to work everywhere.

# The Text Is Too Large
medium | Mobile Development, Accessibility
Some users have set their phone to very large letters. What does a good app do?
+ It uses the setting, and lets the layout grow with it
- It keeps its sizes, as the design was made for these
- It makes the letters larger up to 110%, and then stops
- It shows a hint that the setting should be changed
> About a quarter of all users change the size. So use sizes that grow (`sp`, Dynamic Type), no fixed heights, and test it with the largest. What is beside each other may then be below each other.

# An Icon Without a Word
easy | Mobile Development, Accessibility
A button only has a picture of a waste bin. What does somebody hear who uses a screen reader?
+ "Button", unless the app gives it a description
- "Delete", as the reader recognizes the picture
- Nothing, as pictures are always left out by it
- The name of the color, followed by its size
> The description should say what it does ("Delete message"), and not what it looks like. Pictures that are only decoration are marked as such, so that the reader skips them.

# How Long Is a Launch?
medium | Mobile Development, Performance
An app needs 3 seconds until something can be seen after a tap on its icon. What is the most frequent cause?
+ Many libraries are started before the first screen
- The icon of the app has too many pixels to be shown
- The phone has too few free places in its storage
- The store checks each time whether the app is paid
> Analytics, ads and crash reports are all started "quickly" on the main thread, and together they take seconds. Start only what the first screen needs, and the rest afterwards. Measure it *cold*, when the app wasn't in memory.

# App Size
easy | Mobile Development, Releases
What does an *app bundle* on Android, or *app thinning* on iOS, do?
+ Each phone loads only the parts that it needs
- The app is compressed until it starts more slowly
- Old versions of the app are removed by the store
- Several apps of a company become a single one
> Pictures for other screens, code for other processors and texts in other languages stay in the store. A smaller app is installed more often, above all with slow networks.

# Lifetime of a Coroutine
medium | Mobile Development, Kotlin
```kotlin
GlobalScope.launch {
    val user = api.loadUser()
    nameLabel.text = user.name
}
```
What is the problem with this in a screen on Android?
+ It goes on when the screen has been closed
- It blocks the main thread while it's loading
- It can only be called once in the whole app
- It is started only after the next restart
> Nobody stops it, it holds the screen in memory, and then it changes one that is gone, on a wrong thread, too. In `viewModelScope` or `lifecycleScope`, it's canceled together with its owner.

# `launch` or `async`?
easy | Mobile Development, Kotlin
Two requests should run at the same time, and both results are needed. What do you use in Kotlin?
+ `async` for both, and `await` for the results
- `launch` for both, and a pause of one second
- `runBlocking` for both, one after the other
- `withContext` for both, one after the other
> `async` returns a `Deferred` with the result. `launch` is for work without one. `withContext` waits for the first before the second begins, and `runBlocking` blocks the thread.

# Which Dispatcher?
easy | Mobile Development, Kotlin
A suspending function reads a large file with ordinary, blocking calls. Where does it belong?
+ `withContext(Dispatchers.IO)`
- `withContext(Dispatchers.Main)`
- `withContext(Dispatchers.Default)`
- `withContext(NonCancellable)`
> `IO` has many threads, which may wait. `Default` has about as many as the processor has cores, for calculations: if they all wait for files, nothing else gets done.

# State or Event?
hard | Mobile Development, Kotlin
A view model has `StateFlow<Boolean>` named `showSaved`, and the screen shows a message if it's `true`. After turning the phone, the message is there again. Why?
+ A new collector gets the last value at once
- A flow can only have one collector at a time
- Turning the phone creates a new view model
- A flow sends each value exactly two times
> State is for what is true all the time. "Saved" happens once. So reset it after it was shown, or give the message a beginning and an end in the state.

# Equal, but Not the Same
easy | Mobile Development, Kotlin
```kotlin
data class Point(val x: Int, val y: Int)

val a = Point(1, 2)
val b = Point(1, 2)
println("${a == b} ${a === b}")
```
What does this print?
+ `true false`
- `true true`
- `false true`
- `false false`
> `==` calls `equals`, which a data class compares by its values. `===` asks whether it is the same object. In Java, `==` on objects is what `===` is here.

# What Can Be Null?
easy | Mobile Development, Kotlin
```kotlin
val name: String? = null
println(name?.length ?: -1)
```
What does this print?
+ `-1`
- `0`
- `null`
- Nothing, it crashes
> `?.` only goes on if `name` isn't null, and returns null otherwise. `?:` then takes what is on its right. Only `name!!.length` would crash.

# All Cases, or an Error
medium | Mobile Development, Kotlin
What do you gain if the states of a screen are a `sealed interface`, and not strings?
+ The compiler says if a `when` forgets a state
- The states take less memory than strings do
- The app can create new states while it's running
- The states are saved when the app is closed
> All kinds are known when compiling. If somebody adds `Offline`, each `when` without it is an error, and not a white page for users. In addition, each kind can have data of its own, such as the message of an error.

# Drawn Again and Again
hard | Mobile Development, Kotlin
```kotlin
@Composable
fun Contacts(contacts: List<Contact>) {
    val sorted = contacts.sortedBy { it.name }
    LazyColumn { items(sorted) { Row(it) } }
}
```
What is the most useful improvement?
+ `remember(contacts)` around the sorting
- `GlobalScope` to sort in the background
- `Column` in place of the `LazyColumn`
- `mutableListOf` for the sorted contacts
> A composable can run again for each picture, and sorts each time. `remember` keeps the result until the contacts change. Even better, sort in the view model. With a `Column`, all rows would be made at once.

# Two That Hold Each Other
medium | Mobile Development, Swift
```swift
class Player {
    var onEnd: (() -> Void)?
    func start() {
        onEnd = { self.stop() }
    }
    func stop() {}
}
```
What is the problem?
+ The player and the closure keep each other alive
- The closure is called before the player has begun
- The player can't have a closure as a property
- The closure makes a copy of the player each time
> Swift counts references. The player holds the closure, and the closure holds the player, so neither count ever gets to zero. With `{ [weak self] in self?.stop() }`, the closure no longer holds it.

# `weak` or `unowned`?
medium | Mobile Development, Swift
What is the difference between `weak` and `unowned`?
+ `weak` becomes `nil`, and `unowned` crashes
- `weak` is for classes, `unowned` for structs
- `weak` is slower to write, otherwise the same
- `weak` holds the object, `unowned` does not
> Neither keeps the object alive. If it's gone, a `weak` reference is `nil`, which is why it's optional. `unowned` promises that the object is still there, and access crashes if it isn't. If in doubt, use `weak`.

# A Struct Is Copied
easy | Mobile Development, Swift
```swift
struct Point { var x = 0 }
var a = Point()
var b = a
b.x = 5
print(a.x)
```
What does this print?
+ `0`
- `5`
- `nil`
- Nothing, it's an error
> Structs are values, so `b` is a copy. If `Point` were a class, both would be the same object, and it would print 5. This is why much in Swift is a struct: nobody else can change your value behind your back.

# Unwrapping With Force
easy | Mobile Development, Swift
```swift
let age = Int(field.text!)!
```
A user types "twelve". What happens?
+ The app crashes, since `Int("twelve")` is `nil`
- The age is 0, as this is the default of an `Int`
- The age is 12, as Swift understands the word
- The compiler shows an error for this line of code
> `!` says "I know that there is a value", and here nobody knows it. Use `guard let age = Int(text) else { … }`, and tell the user what is expected.

# Back to the Main Actor
medium | Mobile Development, Swift
What does `@MainActor` in front of a class in Swift ensure?
+ Its methods and properties run on the main thread
- There's only one object of this class in the app
- The class is loaded first when the app is started
- Its methods can't be interrupted by a phone call
> What belongs to the screen may only be changed there. With `@MainActor`, the compiler checks it, and others have to call with `await`. Before, a forgotten `DispatchQueue.main.async` was only noticed by users.

# Who Owns the State?
hard | Mobile Development, Swift
In SwiftUI, a view creates its model with `@ObservedObject var model = Model()`. The list in it is empty again and again. Why?
+ The model is made anew whenever the view is
- The model can only hold numbers and strings
- The model is sorted out when it isn't visible
- The model needs a server to keep its values
> Views are structs, and made all the time. `@ObservedObject` is for a model that somebody else owns. `@StateObject` (or `@State` with `@Observable`) keeps it as long as the view is on the screen.

# Frame or Bounds?
medium | Mobile Development, Swift
What is the difference between `frame` and `bounds` of a `UIView`?
+ `frame` is in the system of the parent, `bounds` in its own
- `frame` has the size in pixels, and `bounds` has it in points
- `frame` is before the animation, and `bounds` is after it
- `frame` has the shadow as well, and `bounds` doesn't have it
> Both are rectangles. A scroll view shows it best: when scrolling, its `frame` stays, and the origin of its `bounds` moves. If a view is rotated, its `frame` gets larger, and its `bounds` don't.

# Stateless or Stateful?
easy | Mobile Development, Flutter
When does a widget in Flutter have to be a `StatefulWidget`?
+ If it keeps something that changes while it's shown
- If it gets any value from the widget above it
- If it has more than one child in its `build` method
- If it loads a picture or a font from the network
> A `StatelessWidget` can look different each time, too, but only if its parent gives it other values. An open menu or a running animation is state. The widget itself is made anew all the time, while its `State` object stays.

# What Is a Key For?
medium | Mobile Development, Flutter
A list in Flutter has rows with a checkbox each. The first one is removed, and then the wrong boxes are ticked. What helps?
+ A `ValueKey` with the id of each row
- A `GlobalKey` that all rows share
- A `setState` after each removed row
- A `Container` around each checkbox
> Without a key, Flutter compares by position and type: the second row now gets the state of the first. With a key made from the id, the state moves along with its row.

# Futures in `build`
hard | Mobile Development, Flutter
```dart
Widget build(BuildContext context) {
  return FutureBuilder(future: loadUser(), builder: showUser);
}
```
What is the problem?
+ A new request can begin with each rebuild
- A `FutureBuilder` can only be used once
- The request blocks the thread of the screen
- The user is only shown after a hot reload
> `build` may run with each picture, for example when the keyboard opens. So begin the request in `initState`, keep the `Future` in the state, and give this one to the builder.

# One Thread, but Not Blocked
medium | Mobile Development, Flutter
Dart runs your code in one thread. Parsing a JSON file of 20 MB makes the app stutter, although it's in an `async` function. What helps?
+ Move it to an isolate, for example with `compute`
- Write `await` in front of each line of the function
- Use a `Stream` in place of the `Future` as a result
- Call `setState` more often while it is being parsed
> `async` only helps with *waiting*. Parsing is work, and it happens on the same thread as drawing. An isolate has its own thread and its own memory, and gets messages.

# What Does React Native Draw?
easy | Mobile Development, React Native
What is a `<Text>` in React Native on the screen?
+ A native text view of the system
- An HTML element in a hidden browser
- A picture that JavaScript has drawn
- A text on a canvas of the framework
> This is the difference to apps in a browser window, and to Flutter, which draws everything itself. Your JavaScript describes the screen, and React Native makes the system's own views from it.

# A Long List in React Native
medium | Mobile Development, React Native
A `ScrollView` with 3,000 rows takes 8 seconds to open. Why, and what do you use?
+ It makes all rows at once; use a `FlatList`
- It loads all rows twice; use a `SafeAreaView`
- It sorts all rows; use a `Modal` for the list
- It checks all rows; use the `strict` mode
> `FlatList` only makes the rows near the visible part. It needs a stable `keyExtractor`, and rows that aren't drawn again without need, so `memo` and no new functions for each one.

# The Animation Stutters
hard | Mobile Development, React Native
An animation in React Native stutters whenever a large answer is processed in JavaScript. What is the best remedy?
+ Let it run on the UI thread, with a native driver
- Make it slower, so that fewer pictures are missed
- Start it with a `setTimeout` of zero milliseconds
- Put the answer in a global variable before parsing
> JavaScript has one thread. If it's busy, an animation that is calculated there stands still. With `useNativeDriver` or Reanimated, the whole animation is handed over at the start, and no longer needs JavaScript.

# One Code for Both?
medium | Mobile Development, Architecture
Which reason speaks *against* one shared code for Android and iOS, and for two native apps?
+ The app needs new functions of the systems on day one
- The app has many forms, lists and ordinary buttons
- The team is small, and both apps should look the same
- The team already knows JavaScript or Dart very well
> Widgets, watches, or augmented reality come first and best with the native tools. For forms and lists, one code saves a good part of the work. A way in between: shared logic (Kotlin Multiplatform), and a native screen for each.

# What Is Worth a Permission?
medium | Mobile Development, Permissions
A weather app wants the exact location all the time, "to be more precise". What does it really need?
+ The rough location, while the app is being used
- The exact location, but only during the night
- The exact location, also when the app is closed
- No location at all, and the name of the user
> Weather is the same within some kilometers, and both systems offer a rough location. Each permission that is too much costs trust, and questions from the store's reviewers. Searching for a town by name should work as well.
