# test: JSON is found, whatever is around it
fence = "`" * 3
for text in ['{"name": "Ann", "age": 30}', f'Sure!\n{fence}json\n{{"name": "Ann", "age": 30}}\n{fence}\nAnything else?', 'I used {braces}: {"name": "Ann", "age": 30}.']:
    equal(gateway(Model(text)).ask_json("Who?", {"name": str, "age": int}), {"name": "Ann", "age": 30}, text)
# test: After a wrong answer, it asks once more and says what was wrong
model = Model('{"name": "Ann"}', '{"name": "Ann", "age": 30}')
equal(gateway(model).ask_json("Who?", {"name": str, "age": int}), {"name": "Ann", "age": 30})
equal(len(model.prompts), 2, "Calls of the model")
assert "Who?" in model.prompts[1] and "age" in model.prompts[1], f"The second prompt needs the question and the field that is missing, but is {model.prompts[1]!r}"
# test: After two wrong answers, it gives up
model = Model("I don't know")
raises(BadAnswer, lambda: gateway(model).ask_json("Who?", {"name": str}))
equal(len(model.prompts), 2, "Calls of the model")
# test: Wrong types are wrong answers
for text in ['{"age": "30"}', '{"age": true}', '{"age": null}', '{"age": 3.5}', "[30]"]:
    raises(BadAnswer, lambda: gateway(Model(text)).ask_json("How old?", {"age": int}))
# test: It can be asked again after a wrong answer, and isn't stuck with it
model = Model("no", "no", '{"ok": true}')
g = gateway(model)
raises(BadAnswer, lambda: g.ask_json("Fine?", {"ok": bool}))
equal(g.ask_json("Fine?", {"ok": bool}), {"ok": True})
