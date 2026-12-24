from cast import build

for name, skin, hair in [
    ("curly", "b65f38", "201626"),
    ("elder", "c17e55", "d3c8bb"),
    ("twist", "9b4b2a", "1e1420"),
    ("beard", "b05e34", "291a24"),
]:
    build(name, skin, "ce8a43", "815031", hair, name)
