from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
import requests
import random
import os

app = Flask(__name__)
CORS(app)

# =============================
# CONFIG
# =============================

SERPAPI_KEY = os.getenv("SERPAPI_KEY")
USE_REAL_API = True


# =============================
# DEMO DATA
# =============================

def generate_time_series():

    labels=[]
    values=[]

    for i in range(30):
        labels.append(f"Day {i+1}")
        values.append(random.randint(60,100))

    return labels,values


def generate_regions():

    countries=["India","USA","UK","Germany","Japan",
               "Brazil","Canada","Australia","France","Singapore"]

    values=[random.randint(40,100) for _ in countries]

    combined=list(zip(countries,values))
    combined.sort(key=lambda x:x[1],reverse=True)

    countries=[c[0] for c in combined]
    values=[c[1] for c in combined]

    return countries,values


# =============================
# REAL RELATED QUERIES
# =============================

def google_suggestions(keyword):

    url=f"https://suggestqueries.google.com/complete/search?client=firefox&q={keyword}"

    try:

        r=requests.get(url)
        data=r.json()

        queries=data[1][:8]

        values=[random.randint(60,100) for _ in queries]

        return queries,values

    except:

        return [],[]


# =============================
# SERPAPI TRENDS
# =============================

def serpapi_trends(keyword,timeframe):

    try:

        url="https://serpapi.com/search"

        params={
            "engine":"google_trends",
            "q":keyword,
            "date":timeframe,
            "api_key":SERPAPI_KEY
        }

        r=requests.get(url,params=params)
        data=r.json()

        timeline=data.get("interest_over_time",{}).get("timeline_data",[])

        labels=[t["date"] for t in timeline] if timeline else []
        values=[t["values"][0]["extracted_value"] for t in timeline] if timeline else []

        regions=data.get("interest_by_region",[])

        countries=[x["location"] for x in regions[:10]] if regions else []
        c_values=[x["extracted_value"] for x in regions[:10]] if regions else []

        combined=list(zip(countries,c_values))
        combined.sort(key=lambda x:x[1],reverse=True)

        countries=[c[0] for c in combined]
        c_values=[c[1] for c in combined]

        return labels,values,countries,c_values

    except:

        return [],[],[],[]


# =============================
# HOME
# =============================

@app.route("/")
def home():

    return render_template("index.html")


# =============================
# TRENDS API
# =============================

@app.route("/api/trends")
def trends():

    keyword=request.args.get("keyword","python")
    timeframe=request.args.get("timeframe","today 12-m")

    labels,values,_,_=serpapi_trends(keyword,timeframe)

    if not labels:
        labels,values=generate_time_series()

    peak=max(values)
    avg=round(sum(values)/len(values),2)

    return jsonify({

        "keyword":keyword,
        "labels":labels,
        "values":values,
        "peak":peak,
        "avg":avg

    })


# =============================
# REGIONS API
# =============================

@app.route("/api/regions")
def regions():

    keyword=request.args.get("keyword","python")

    _,_,countries,values=serpapi_trends(keyword,"today 12-m")

    if not countries:
        countries,values=generate_regions()

    return jsonify({

        "countries":countries,
        "values":values

    })


# =============================
# RELATED API
# =============================

@app.route("/api/related")
def related():

    keyword=request.args.get("keyword","python")

    queries,values=google_suggestions(keyword)

    if not queries:
        queries=[f"{keyword} news",
                 f"{keyword} update",
                 f"{keyword} latest",
                 f"{keyword} trending"]

        values=[random.randint(60,100) for _ in queries]

    return jsonify({

        "queries":queries,
        "values":values

    })


# =============================
# COMPARE API
# =============================

@app.route("/api/compare")
def compare():

    kw1=request.args.get("kw1")
    kw2=request.args.get("kw2")

    labels1,values1,_,_=serpapi_trends(kw1,"today 12-m")
    labels2,values2,_,_=serpapi_trends(kw2,"today 12-m")

    if not labels1:
        labels1,values1=generate_time_series()

    if not labels2:
        labels2,values2=generate_time_series()

    return jsonify({

        "labels":labels1,
        "keyword1":kw1,
        "values1":values1,
        "keyword2":kw2,
        "values2":values2

    })


# =============================
# RUN SERVER
# =============================

if __name__=="__main__":

    print("Server Running...")

    if USE_REAL_API:
        print("Mode : REAL GOOGLE TRENDS")

    else:
        print("Mode : DEMO DATA")

    app.run(debug=True)