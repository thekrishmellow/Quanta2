import tempfile
from pathlib import Path
from ingest_pipeline import IngestPipeline

sample_text = """Customer: John Doe
Amount: $2500
Date: 2025-11-15

Item,Price,Qty
WidgetA,10,2
WidgetB,5,5
WidgetC,7,3
"""

def test_text_ingestion():
    with tempfile.TemporaryDirectory() as tmp:
        test_file = Path(tmp) / 'sample.txt'
        test_file.write_text(sample_text)
        pipeline = IngestPipeline(Path(tmp) / 'storage')
        result = pipeline.run(str(test_file))
        assert result['schema_storage_type'] == 'sql'
        assert any(t['name'] == 'detected_csv_table' for t in result['tables'])
        assert len(result['key_values']) >= 2
