import re
from io import BytesIO

from fastapi import HTTPException

from ..infrastructure.images import read


def bundle(data: dict):
    import zipfile

    from fastapi.responses import Response

    items = data.get("items", [])
    if not 1 <= len(items) <= 10:
        raise HTTPException(422, "请选择 1 至 10 张图")
    buf = BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for i, item in enumerate(items, 1):
            im = read(item["src"])
            stamp = item.get("stamp", "")
            if not re.fullmatch(
                r"C(?:0[1-9]|1[0-2])_[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}", stamp
            ):
                raise HTTPException(422, "抓拍时间无效")
            raw = BytesIO()
            im.save(raw, format="PNG")
            if buf.tell() + raw.tell() > 150_000_000:
                raise HTTPException(413, "文件太大，请分批导出")
            z.writestr(f"{i:02}_{stamp}.png", raw.getvalue())
    return Response(buf.getvalue(), media_type="application/zip")
