sed -i 's/cost_cents \* 50/cost_cents * 30/; s/fixed \/ len(flats)/fixed * f.area \/ sum(x.area for x in flats)/' heatbill/sharing.py
