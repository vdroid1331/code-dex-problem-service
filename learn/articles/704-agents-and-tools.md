# Agents: Models That Use Tools
Language models
How a model calls a function, when a fixed path is better, and how to keep it from doing harm.
quiz: how-a-tool-is-called, a-fixed-path-or-an-agent, ninety-five-percent-ten-times, three-things-that-are-dangerous-together
---
A model can only write text. To *do* something, it writes which function it wants, with which arguments. **Your** program runs it, and sends the result back.

```mermaid
sequenceDiagram
  participant U as User
  participant P as Your program
  participant M as Model
  U->>P: Is my parcel late?
  P->>M: question + list of tools
  M-->>P: call track(id: 42)
  P->>P: check and run it
  P->>M: result: arrives on Friday
  M-->>P: "It arrives on Friday."
  P-->>U: answer
```

If this goes round until the model says it's finished, we call it an **agent**.

```python
for step in range(MAX_STEPS):
    reply = model(messages, tools)
    messages.append(reply)
    if not reply.tool_calls:
        return reply.text
    for call in reply.tool_calls:
        messages.append(run_checked(call))
raise TooManySteps
```

## Do you need one?

If you know the steps in advance, write them down as code: first this, then that, with a model call where language is needed. That is cheaper, faster and easier to test. An agent is for tasks in which the next step depends on what the last one found.

And do the sum: if each step is right in 95 percent, ten steps in a row are right in only 60.

## Good tools

The model knows only the name, the description and the parameters. So write them as for a new colleague: when to use it, what it returns. A few clear tools are better than thirty similar ones. Give back errors as text that helps: "No order 42. Ids have 8 digits."

## Keep it safe

- **You check, not the model.** Is this user allowed to do that? Are the arguments valid?
- **Ask a person** before something can't be undone: pay, delete, send.
- **Limits:** number of steps, time, money.
- **The dangerous three:** private data, foreign content, and a way out to the internet. If an agent has all three, a page on the web can make it send your data away. Take away one of them.

## Is it any good?

Collect real tasks with a clear end: "the order is canceled, and nothing else". Check the **result**, not the way there. Let each run several times, as the same question can take another path. When something goes wrong, read the whole log of that run. It's nearly always more helpful than a new prompt.
