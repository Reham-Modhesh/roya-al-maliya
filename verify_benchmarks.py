import os
from train_socio_economic_model import get_socio_economic_benchmark

def test_profile(profile):
    print(f"\nQuery Profile:")
    for k, v in profile.items():
        print(f"  {k}: {v}")
    
    try:
        result = get_socio_economic_benchmark(profile)
        print(f"Result:")
        print(f"  Assigned Cluster: {result['cluster_id']}")
        print(f"  Benchmark Salary (Annual): ${result['benchmark_salary']:,.2f}")
        print(f"  Benchmark Spending (Monthly): ${result['benchmark_spending']:,.2f}")
        
        # Explain the cluster segment
        stats = result['profile_cluster_averages']
        print(f"  Cluster Averages:")
        print(f"    Avg Age: {stats['avg_age']:.1f}")
        print(f"    Avg Seniority Level: {stats['avg_seniority']:.2f} (1: Junior, 4: Director)")
        print(f"    Avg Edu Level: {stats['avg_education_enc']:.2f} (1: Bachelor, 3: PhD)")
    except Exception as e:
        print(f"  Error: {e}")

def main():
    print("==================================================")
    print("Socio-Economic Benchmarking Verification Test")
    print("==================================================")
    
    # Define test profiles covering various demographics and regions
    test_cases = [
        {
            'Age': 25,
            'Education Level': "Bachelor's",
            'Job Title': "Junior Developer",
            'Location': "AL-Jouf"  # Lower cost region, entry level
        },
        {
            'Age': 32,
            'Education Level': "Bachelor's",
            'Job Title': "Software Engineer",
            'Location': "Riyadh"  # High cost region, mid career
        },
        {
            'Age': 38,
            'Education Level': "Master's",
            'Job Title': "Senior Marketing Manager",
            'Location': "Makkah"  # Mid cost region, upper mid career
        },
        {
            'Age': 48,
            'Education Level': "PhD",
            'Job Title': "VP of Operations",
            'Location': "Eastern Province"  # Executive level
        }
    ]
    
    for tc in test_cases:
        test_profile(tc)

if __name__ == '__main__':
    main()
