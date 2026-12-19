const api = async (path, data) => {
    let r = await fetch("/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
      j = await r.json();
    if (!r.ok) throw Error(j.detail);
    return j;
  };
